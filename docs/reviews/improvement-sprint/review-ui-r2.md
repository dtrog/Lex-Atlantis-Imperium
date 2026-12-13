# Review Round 2 — UI (targeted re-review of the repair)

**Reviewer:** independent quality reviewer · **Round:** 2
**Reviewed:** `review-ui-r1.md` (R-UI-1 … R-UI-5), `impl-ui.md` §7–§8, and the changed code.
**Tree:** HEAD `4145777` + pre-existing work + sprint changes. No code edits, no commits by this review.
**Gates re-run:** `npm run lint` **PASS** (0) · `npm test` **PASS** (911/911, 0 fail) · `npm run build` **PASS** · E2E **still environment-blocked** (`CDP WebSocket closed while waiting for Runtime.enable`, reproduced; not a regression signal).
**Visual confirmation:** none — E2E remains unavailable, so all render claims are code-read.

---

## Verdict: **needs_revision**

The repair is real and mostly closes round 1: the five targeted success surfaces no longer render provider product labels, the rite now prices the deferred *Debitum Cruentum* with values that match the engine exactly, focus returns to the trigger, and the confirm paths apply to the freshest state where the API allows it. `impl-ui.md` §7 now honestly admits the r1 claim was false, and §8 documents the sites and probe.

One acceptance clause is still open: **provider product labels still render in the Envoy drawer outside its Settings panel** — the drawer header, its two "consulting…" loading lines, and the failover notices it appends to in-world chat/maps replies. Since U1's criterion was "provider names remain only in EnvoyDrawer Settings", **R-UI-1 is not fully closed**. The fix is five display expressions in one file (pre-existing chrome, not a regression). Two low copy findings and one documentation-accuracy finding do not block on their own.

If the captain instead amends the criterion to allow the Envoy drawer's provider chrome as System-Voice diagnostics, the verdict can flip to pass with no code change. As written, I cannot sign it off.

---

## 1. R-UI-1 — verification of the five sites (all **pass**) and the missed path

Verified by reading the current expressions (no provider value rendered):

| Site | Current code | Result |
| :-- | :-- | :-- |
| Audience ruling header | `CouncilView.tsx:780` `{audienceOutcome.speakerTitle} · The Throne` | **PASS** — no provider |
| Companion briefing | `CodexView.tsx:558` `Live Illustrated Briefing by {codeName} · The Sworn Companion` | **PASS** |
| Architect judges | `CodexView.tsx:846` literal `The Council of Judges` (replaces `{j.providerLabel} · {j.model}`) | **PASS** |
| News briefing + failover | `WarTableView.tsx:194-195` `· the news-wire` / `· a second oracle took up the dispatch`; no `failoverNotice` text rendered | **PASS** |
| Swarm comms badge | `SwarmCommandPanel.tsx:940-942` literal `the commission` for non-deterministic senders | **PASS** |

### R2-UI-1 — Missed render path: provider labels in the Envoy drawer outside Settings — **medium** — *the only blocker*

**Problem.** `EnvoyDrawer.tsx` was not touched by the repair (mtime 2026-12-10), and it still renders provider/model outside the Settings panel:
- `EnvoyDrawer.tsx:323` — drawer header under the companion name: `{activeCompanion.codeName} · {activeProvider.toUpperCase()} ({activeModel})` → e.g. "SENTINEL-IV · GEMINI (gemini-4-hydrogen)". Always visible while the Envoy is open.
- `EnvoyDrawer.tsx:645-646` — in-chat loading lines: "Querying strategic map coordinates via GEMINI (model)…" / "Consulting GEMINI (model)…".
- `EnvoyDrawer.tsx:229-230` and `:262-263` — `json.failoverNotice` is appended verbatim to the Envoy's in-world reply / maps answer; the router builds that notice from `providerLabel` (`llmFailoverRouter.ts:389-393`, labels at `server.ts:81,96,116,131`), so it renders "Auto-failover: Google Gemini (…) → OpenAI API (…)".

The Settings panel (`EnvoyDrawer.tsx:463` and the provider list) is allowed and should keep the names. The header/loading/failover are fiction chrome, not Settings.

**Why it was missed.** Round 1's five sites were the ones I found; the drawer's own chrome and failover notice are a sixth/seventh path. The verifier's D1 literal grep cannot see them because the values are interpolated.

**Required fix.** At those five expressions, render in-world system prose instead of the provider label — e.g. header "… · The Sworn Companion", loading "Consulting the oracles…", failover "[a second oracle took up the dispatch]" — or confine the notice to Settings. No data/plumbing change needed; `activeProvider` may stay for the Settings form.
**Smallest repair scope:** `src/components/EnvoyDrawer.tsx:229-230`, `:262-263`, `:323`, `:645-646` (display-only). Then correct the generalisation in `impl-ui.md` §8 ("Provider product names now render only in EnvoyDrawer Settings → Secrets" — not yet true).
**Note:** this is pre-existing chrome, not a regression from the repair round; it blocks only because the U1 acceptance is absolute.

**Also noted, not required:** `App.tsx:695` (demo-walkthrough assertion detail `Active: ${provider}/${model}`) is a QA/system-voice surface by design. Allowed as diagnostics; scrub only if the captain wants the absolute rule everywhere.

---

## 2. R-UI-2 — debt pricing: **pass** (independently probed)

`diffConsequences` now diffs `atrocityDebts` by `id` (composite fallback for corrupt saves) and appends one line per **new** entry, derived from the simulated `after` state (`RiteOfConsequence.tsx:98-113`). No formula is re-derived.

Probe (`/tmp/rite_debt_probe2.tsx`, tsx, not committed; campaign at cycle 7):

| Action | Engine debt | Rite line produced | Verdict |
| :-- | :-- | :-- | :-- |
| `killSlave` (two slaves) | `slavery`, severity 35, due 8 | `Debitum Cruentum filed: slavery, severity 35, due cycle 8.` | **exact** |
| `terminateUnfitHeir` | `eugenics`, severity 60, due 9 | `Debitum Cruentum filed: eugenics, severity 60, due cycle 9.` | **exact** |
| `terminateUnfitLineage` | none filed | no `Debitum Cruentum` line | **correct** |
| Incremental (second kill, one debt already present) | one new debt | exactly one line, the new entry | **new-entries-only confirmed** |

The sibling paths that file no debt (lineage purge; family sale) correctly show no debt line, so the rite does not invent consequences.

### R2-UI-2 — the debt line is exact but only partly in-world — **low** (copy; not blocking)

`Debitum Cruentum filed: slavery, severity 35, due cycle 8.` mixes canon ("Debitum Cruentum", "filed") with the engine's internal severity scalar, which has no player-facing scale. The due cycle is the actionable datum and should stay exact; "severity 35" reads as telemetry inside an otherwise in-world ledger. Suggested: *"A slavery debt is entered against the house; the Chancery collects it in Cycle 8."* (keep the exact due cycle; drop or band the severity). The list stays short — kill/terminate add one line, purge adds none — so the overlay does not become a wall of text (worst case is the six named heirs plus a truncation note, unchanged from r1).

---

## 3. R-UI-3 / R-UI-4 — **addressed**

- **Focus return (R-UI-3):** `RiteOfConsequence` captures `document.activeElement` when it opens and restores it in the effect cleanup on close/unmount, guarded by `document.contains(target)` (`RiteOfConsequence.tsx:153-172`). Tab trap and Cancel-first focus are unchanged. Verified by code; visual confirmation impossible.
- **Confirm freshness (R-UI-4):** `App.tsx:1784-1788` sell-family now uses `setCampaign(prev => sellFamilyMember(prev, kind, id))`; kill/terminate were already functional. `HouseholdHubPanel.tsx:44-49,136-139` keeps a `campaignRef` refreshed every render and doses from `campaignRef.current` because `onUpdate` takes a state. Preview lines remain derived at open time and the log says so — deliberate, and the modal blocks mutation paths.
- **R-UI-5:** recorded honestly (no component test harness; probe used instead). No test file was added, as before; acceptable for this sprint and carried as debt.

---

## 4. In-world coherence across rite, digest and Council — **one new nit**

- Coherent: *Ritus Consequentiae* / "Let the Lex be done" / "Chancery's Ledger" / "Chancery's Warning" / "Denarii" / suspicion bands as words. The rite's ledgers and the digest's prose share the Chancery register.
- **R2-UI-3 (low):** the audience header now appends `· The Throne` to every authority's `speakerTitle` (`CouncilView.tsx:780`). `speakerTitle` is the authority's `latinTitle` (`audienceEngine.ts:235,280,307`), e.g. *Collegium Iuris · Vol. I–VII*, *Custodes Morum · §M.1–§M.11*, *Consensus Collegii · §4.4*, *Magister Umbrae · §2.10 & §13.6*. The result reads "Collegium Iuris · Vol. I–VII · The Throne" — factually wrong for the Councils and, for Markus Vellus, contradicts §2.10 (he rules *behind* the throne). Fix: use an authority-neutral in-world suffix ("· in Audience") or omit it; the provider-label removal does not need a replacement phrase at all even though it is better than a vendor name.

---

## 5. `impl-ui.md` corrections — honest, with one stale number and one over-claim

- **§7 is honest:** it states the r1 claim "did not hold at review time" and why (dynamic `providerLabel`/`provider`/`providerUsed`, invisible to a literal grep). **PASS.**
- **§8 documents the five sites and the debt probe** with before/after and a matching probe table. **PASS.**
- **R2-UI-4 (low, documentation accuracy):** the log still says **909/909** in three places (`impl-ui.md:5`, `:100`, `:182`); the actual tree is **911/911** (verified twice). Not a code defect; the log is stale.
- The sentence "Provider product names now render only in `EnvoyDrawer` Settings → Secrets" (§8, R-UI-1) is **not yet true** because of R2-UI-1; correct it with the repair.
- Minor: §7's line anchors for the suspicion sites (`ImperatorDispositionPanel.tsx:118`, `PolityView.tsx:1318/1393`) are off by one against the current tree (`:119`, `:1319`, `:1395`). Cosmetic; noted only so the log stops accreting drift.

---

## 6. Gates and scope

| Gate | Result |
| :-- | :-- |
| `npm run lint` | **PASS** — exit 0 |
| `npm test` | **PASS** — 911/911, 0 fail (~2.8 s) |
| `npm run build` | **PASS** — exit 0, chunk warning only |
| E2E | **FAIL — environment** (CDP closes before `Runtime.enable`; reproduced, no page script runs) |
| No commit | `git log --oneline -1` → `4145777` |
| Scope | repair changed only display wiring in UI files + the log; no engine/state-schema/tests/e2e/dependency edits; `EnvoyDrawer.tsx` untouched (the missed path) |

---

## 7. Player-experience judgement after repair

- **Does the rite price the delayed consequence without becoming a wall of text?** Yes. One exact line per new debt, keyed off the simulated state, and only when the engine actually files a debt; the overlay stays at roughly 5–7 lines for the common acts (purge adds none). The debt line is the one place the register slips into telemetry (R2-UI-2).
- **Is the vocabulary coherent across rite, digest and Council?** Mostly: "Chancery's Ledger / Warning", "Debitum Cruentum", "Denarii", banded suspicion. Two seams: the mechanical "severity 35" token, and "· The Throne" glued to council and Markus titles (R2-UI-3).
- **Does the fiction hold in the shell?** The title/audience/Codex surfaces do. The Envoy drawer does not yet (R2-UI-1).

---

## 8. Required for sign-off

1. **R2-UI-1** — remove provider labels from the Envoy drawer's header, loading lines and failover notices (or get an explicit captain exception for Envoy chrome as System-Voice diagnostics); correct the §8 generalisation.
2. Optional in the same pass: **R2-UI-2** debt-line copy, **R2-UI-3** "The Throne" suffix, **R2-UI-4** 909 → 911 and stale anchors.

Re-review after the fix can be a five-line code read plus the three gates; no E2E dependency.

---

*End of round-2 review. Verdict needs_revision; blocker R2-UI-1 (Envoy drawer provider chrome); R-UI-2, R-UI-3 and R-UI-4 confirmed addressed. No code, test or dependency edits by this reviewer.*
