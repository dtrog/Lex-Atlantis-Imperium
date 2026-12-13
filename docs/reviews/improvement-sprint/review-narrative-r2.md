# Review — NARRATIVE, Round 2 (targeted re-review after repair)

> **Reviewer:** lore-historian (t14) · **Date:** 2026-12-13 · **Subject:** repair of the eight round-1 findings in `review-narrative-r1.md`, against N1/N2 of `06-improvement-backlog.md`.
> **Read-only on product code; no edits; no commits.**
> **Verdict: PASS** — all eight findings are closed against code, the repaired passages are historically and numerically accurate, and the four re-sampled claims show no reintroduced drift. Two non-blocking polish notes are recorded in §6 for a future copy pass; neither requires another review round.

---

## 1. Method & gates

**Read first:** `review-narrative-r1.md`; `impl-narrative.md` (repair-round mapping + R1 follow-up); the repaired guides (`servitude-and-the-slaver.md`, `feature-overview-good-and-evil.md`, `gameplay-complete-guide.md`, `lore-doctrine-and-culture.md`); `src/game/docParityRegistry.ts` / `.test.ts`; and the implementing code: `RiteOfConsequence.tsx`, `slaveEconomyEngine.ts`, `eugenicsEngine.ts`, `atrocityDebt.ts`, `npcDisposition.ts`, `CouncilView.tsx`, `CycleLedgerDigest.tsx`, `audienceEngine.ts`, `beastLabEngine.ts`, `suspicionBand.ts`, `App.tsx`, `markusLedger.ts`.

**Commands run at review time**

| Gate | Result |
| :--- | :--- |
| `npm run lint` | **PASS** — exit 0, no diagnostics |
| `npm test` | **PASS** — 911/911, 0 fail (3.0 s) |
| `tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts` | **PASS** — 30/30 |
| `git status --porcelain` | 52 paths; last commit still `4145777`; no new commit |
| `grep -rn "Dinarii" docs/*.md` | no matches |

`docs.test.ts` remains unchanged; no pinned table was reflowed (docs suite green); the repair touched docs + the parity test, plus the explicitly-authorized UI follow-up in `RiteOfConsequence.tsx:100-109` (see §5).

---

## 2. Closure of the eight round-1 findings

| ID | Round-1 defect | Repair evidence | Code verified | Result |
| :--- | :--- | :--- | :--- | :--- |
| **N-R1** | Rite falsely claimed to price the deferred *Debitum Cruentum* | `docs/servitude-and-the-slaver.md:160` now: names the body; prices **immediate** ethics/tyranny/Dominance/coin; "when the act files one, names the *Debitum Cruentum* with its severity and due cycle"; debt lands **1–3 cycles later**; pre-flight telegraphs it | `RiteOfConsequence.tsx:100-109` diffs `atrocityDebts` and prints only **new** entries (`debtsBefore` set `:105-108`): `"Debitum Cruentum filed: {kind}, severity {severity}, due cycle {dueCycle}."`; `killSlave` deposits one (`slaveEconomyEngine.ts:103`, severity 35); `dueCycle = cycle + 1 + floor(sev/40)` (`atrocityDebt.ts:38`) → 1–3; pre-flight reads `dueCycle <= cycle + 1` (`App.tsx:599`) | **CLOSED** |
| **N-R2** | "zealot" is not an NPC archetype | `docs/feature-overview-good-and-evil.md:28` now reads "sycophant, spymaster, denouncer" | `npcDisposition.ts:68` defines `denouncer` (alongside sycophant `:46`, spymaster `:57`); sole consumer is still the briefing (`strategyEngine.ts:3777`) | **CLOSED** |
| **N-R3** | Standing tiers falsely placed "in the Council" | `gameplay-complete-guide.md:173`: tiers are read in the **Chancery's Ledger**; his spoken verdict "still colours the Council briefing" | `markusStandingTier`/`markusPurgeImminent` render only in `CycleLedgerDigest.tsx:58,101,105`; `CouncilView.tsx` has no tier vocabulary (grep empty) but does render `markusBriefing` (`:1415`) | **CLOSED** |
| **N-R4** | Purge's no-agent fallback and spouse-agent undisclosed | `gameplay-complete-guide.md:171` now: "one autonomous agent of lowest loyalty is removed if any remain — the victim may be a spouse-agent, and the household record is struck with them — while with no agent left only the court's costs fall due", followed by `+10` Suspicion / `−5` Dominance / settle `60` | `markusLedger.ts:106-143`: `victim === null` leaves the roster empty but still applies `+10`/`−5`; `detachPurgedAgent` (`:145+`) clears spouse state and household references when the victim is `spouseAgentId` | **CLOSED** |
| **N-R5** | First `DA` use preceded its gloss | `gameplay-complete-guide.md:44` now "`150` Denarius Atlantis (`DA`)"; later mentions plain `DA` | First uppercase `DA` in the guide is `:44`; no earlier occurrence; `Dinarii` absent from all guides | **CLOSED** |
| **N-R6** | Republican magistracies imprecise | `lore-doctrine-and-culture.md:58`: **quaestor → aedile → praetor → consul**; **censor** and **tribune** explicitly outside the regular ladder; assemblies: *comitia* for the magistracies, the plebeian council for the tribunes | Historical check below (§3); engine still has none of these as offices (`types.ts:980-1004`), consistent with the abolition fiction | **CLOSED** |
| **N-R7** | Warning overstated | `gameplay-complete-guide.md:173`: "fires only in two cases — … `tyranny ≥ 25` … or a blood-debt falls due next cycle. It never forecasts a levy or a purge" | `App.tsx:597-611`: pre-flight only when `tyranny >= 25` or `atrocityDebts` due `<= cycle + 1` | **CLOSED** |
| **N-R8** | Parity note overran its assertions | `docParityRegistry.test.ts:124-128` now asserts `MARKUS_LEVY_SETTLED === 40`, `MARKUS_PURGE_SETTLED === 60`, `MARKUS_APPROVAL_DELTA` = `−6 / +2 / +8`; imports at `:23-29` | All twelve constants the note/guide name are now pinned (rent 3, levy 60/40/+5, purge 100/+10/−5, settles 40/60, verdict deltas) | **CLOSED** |

**R1's "no claim for `terminateUnfitLineage`" check:** the guide's sentence is generic ("when the act files one") and is attached to the slave-killing bullet; `terminateUnfitLineage` files **no** debt (`eugenicsEngine.ts:155-185` has no `depositAtrocityDebt` call), so the Rite shows no debt line for it and the guide makes no claim it would. `terminateUnfitHeir` does deposit (`eugenicsEngine.ts:100`), and the Rite will show it. Correct.

---

## 3. New-error judgement (history, Latin, voice)

**R6 historical accuracy — now correct.** The regular *cursus honorum* is quaestor → aedile → praetor → consul; the censorship was an extraordinary office outside the ladder, and the tribunate a separate plebeian career; the *comitia* (centuriata/tributa) filled the magistracies while the *concilium plebis* elected the tribunes. The sentence says exactly this, and "the one an extraordinary audit above it, the other the voice of the plebeian *concilium*" is a defensible in-world gloss (the censor conducted the census and *lectio senatus*). No Latin error: *concilium* (neuter) is used correctly; *comitia* plural; the italicized office names are correctly inflected.

**R1 voice/accuracy — correct.** "the ethics, the tyranny, the Dominance and the coin" maps to the four immediate deltas `diffConsequences` prints (Ethical standing, Tyranny, Dominance, Denarii); "severity and due cycle" matches the printed fields; "1–3 cycles later" matches `dueCycle` arithmetic; "pre-flight telegraphs it when the bill is about to fall due" matches `App.tsx:599`. No over-claim remains: the debt is not shown on the overlay as a delta row, only named as filed, which is what the text says.

**Other repairs introduce no new voice or historical error.** R2/R3/R5 are one-word/one-clause corrections; R4 is accurate to `applyPurge` and its detach path; R7 is narrower than before and matches the shipped trigger. The archive register is intact in all four passages.

---

## 4. Re-sampled claims (drift check)

| # | Claim | Code anchor | Result |
| :-- | :--- | :--- | :-- |
| 1 | One sealed audience per cycle; second application refused with no ruling/DA/Dominance (`gameplay-complete-guide.md:161`) | `audienceEngine.ts:326-335` guard before any delta; stamp `:365`; five authorities `:56-165` | **PASS** (no drift) |
| 2 | Clone resale ≤ `200 DA`; trade refused for vat-stock; clone-of-clone keeps identity (`pets-and-beasts.md:88`) | `beastLabEngine.ts:567,582` cap; `:607` refusal; `:661` provenance inheritance | **PASS** (no drift) |
| 3 | Suspicion rendered as quiet/watchful/hostile, no digits (`gameplay-complete-guide.md:173`) | `components/suspicionBand.ts:11-17`; every render site uses it (`ImperatorDispositionPanel.tsx:119`, `PolityView.tsx:1319,1395`, `CycleLedgerDigest.tsx:96-97`); no numeric interpolation remains | **PASS** |
| 4 | Rite vocabulary: names the body, prices immediate acts, names a filed debt by severity and due cycle (`family-relationships.md:154`, `servitude-and-the-slaver.md:160`) | `RiteOfConsequence.tsx:42-90` removals + immediate deltas; `:100-109` new-debt line; `App.tsx:1743-2030` wiring | **PASS** |
| 5 | Currency: first use glossed, then plain, never *Dinarii* | `gameplay-complete-guide.md:44` gloss; `grep -rn "Dinarii" docs/*.md` → none | **PASS** |

---

## 5. Scope & tree

- **NARRATIVE repair files:** `docs/servitude-and-the-slaver.md`, `docs/feature-overview-good-and-evil.md`, `docs/gameplay-complete-guide.md`, `docs/lore-doctrine-and-culture.md`, `src/game/docParityRegistry.test.ts` (plus the previously-changed N1/N2 set). Matches the repair mapping in `impl-narrative.md`.
- **Authorized UI follow-up:** `src/components/RiteOfConsequence.tsx:100-109` (the debt-diff block) landed after round 1 so the R1 sentence could be true. I verified the block does exactly what the guide now says and nothing else: it iterates `after.atrocityDebts`, skips entries already present by key (`:105-108`), and prints the new entry's `kind`, `severity`, `dueCycle` (`:109`). It does not re-derive a formula, mutate state, or add any other consequence line. This is outside the NARRATIVE surface by design; the lead recorded it as a follow-up, and it does not compromise the docs contract.
- **Not touched:** `src/game/docs.test.ts`, `server.ts`, engines outside the parity test, other components, `tests/e2e/**`; no commits (`git log` unchanged).
- Pre-existing aether work and the S1–S3/U1–U3 changes remain in place.

---

## 6. Non-blocking observations (no re-review required)

1. `gameplay-complete-guide.md:171` would read more cleanly with a comma: "while with no agent left, only the court's costs fall due." The meaning is already correct; this is copy polish.
2. `:173` says a blood-debt "falls due next cycle"; the pre-flight condition also catches a debt already due this cycle (`dueCycle <= cycle + 1`). In shipped play a debt is filed with `dueCycle ≥ cycle + 1`, so the sentence is accurate for every debt the game actually creates. If the Codex is revised again, "falls due" without "next cycle" would be exact.
3. The verifier's round-1 defects **D2** (raw suspicion) and **D6** (ledger vocabulary) remain stale against the current tree: every suspicion render uses `suspicionBand`, and the digest kicker is "Chancery's Ledger · Imperial Cycle". Re-run before integration; no doc action.
4. Legacy clones (created before `cloneOf`) still sell at the old price; the guide's "a clone (`cloneOf`)" wording is technically exact. This remains an owner decision, not a doc defect.

---

## 7. Verdict

**PASS.**

All eight round-1 findings are closed against the implementing code; the repaired R1 and R6 sentences are historically and numerically accurate; the parity row now pins everything it claims; the corpus re-samples clean; and the gates are green (`npm run lint` 0, `npm test` 911/911, docs/parity 30/30). No blocking finding remains.

*Read-only re-review. No product code, guides, tests or other reports were modified; no commits. Browser/E2E behaviour remains outside this review's scope and unverified per `07-verification-report.md` §1.1.*
