# Review round 3 (UI) — final re-bind of the census/*damnatio* UI verdict to the settled tree

> **Task:** t19 (review, round 3) · **Reviewer:** design-architect · **Reviewed task:** t5 (ui-engineer), via the t13 O1 repair
> **Date:** 2026-12-13 · **Tree:** `git log -1` = **`d6a205c`** · product code read-only; this report is the only file written.
> **Verdict: PASS.** The O1 repair is present, the rendered copy and behaviour are unchanged, the earlier UI checks re-confirm, and nothing about the UI surface has moved since t13. No finding, no revision.
> **Binding statement:** this report **supersedes `review-ui-r2.md` (t14) for binding purposes** and binds the UI verdict to the current revision. r2's verdict was correct but its **workspace hash went stale for a procedural reason**: r2 was written at **03:51:11**, while the docs repair round (t15) had just written the served guides and the parity test at **03:48:43** — so the hash r2 judged no longer matched the workspace the plugin hashed for delivery. The UI bytes themselves have **not changed since 03:48:08** (t13), and **no product file of any kind changed after 03:51:11** (§2). This round therefore re-binds, not re-audits.
> **Independence:** I did not write t5 or t13. I authored the contracts (t2), and I re-confirmed the reviewer's checks rather than re-deriving them from scratch, per the task.

---

## 1. Bottom line

| Question | Answer |
| :--- | :--- |
| Is the O1 repair present on the settled bytes? | **Yes.** `CENSUS_FINE_CAP` is imported at `App.tsx:22` and `PolityView.tsx:75` and interpolated at `App.tsx:2439` and `PolityView.tsx:2597`; no rendered wording changed because the engine value is 200. |
| Is the docket/rite copy and behaviour intact? | **Yes.** The docket's fixed sentence and the rite's audit line render the same text; the Rite component is byte-unchanged since 00:51 (pre-sprint), so the two-step arm, one-shot `firedRef`, Esc cancel and focus trap are the same behaviour the r1/r2 browser probes exercised. |
| Are gating reasons and the no-numbers rules intact? | **Yes.** Disabled strike buttons show the first engine reason as visible text; heat is rendered only through `censusTierWord`, the class only through `censusClassLabel`, and `witnessHash` is never rendered. |
| Any new hardcoded mechanic value? | **No.** A scoped numeric scan of the two census/damnatio blocks and the App handlers finds only style values; the diff adds no mechanic literal. |
| Did anything move after r2? | **No.** Every product file is older than 03:51:11; the only later writes are reports (and this one). |
| Gates? | `npm run lint` **0**, `npm test` **958/958**, `npm run build` **0** on this exact tree. |
| New findings? | **None.** O2–O6 remain closed/non-blocking and are not reopened. |

---

## 2. The byte state this verdict binds

| File | mtime (2026-12-13) | SHA-256 | Diff vs `HEAD` |
| :--- | :--- | :--- | :--- |
| `src/App.tsx` | **03:48:08** (t13) | `bfa0a7be…24af2b` | +92 / −0 |
| `src/components/PolityView.tsx` | **03:48:08** (t13) | `382df760…430f08` | +274 / −15 |
| `src/components/RiteOfConsequence.tsx` | 00:51:31 (pre-sprint) | — | untouched |
| docs repair (t15) | 03:48:43 | — | docs + `docParityRegistry.test.ts` only |
| `review-ui-r2.md` (t14) | 03:51:11 | — | the verdict this round re-binds |

```text
$ stat … src/App.tsx src/components/*.tsx src/game/*.ts server.ts docs/*.md README.md DOCUMENTATION.md package.json
  | awk '$1" "$2 > "2026-12-13 03:51:11"'
# (no output — no product byte changed after review-ui-r2)
$ git log -1 --oneline
d6a205c feat: introduce improvement council sprint audits, ledger systems, and feature updates
$ git stash list
# empty
```

**Why r2 went stale, precisely:** r2 was written 2 min 28 s after the docs repair landed, while the plugin's workspace hash included the freshly written guides and parity test. The UI hash it judged is identical to the one bound here; the workspace hash is not. That is a procedural mismatch, not a UI change — re-binding is the correct remedy and re-auditing the diff would only duplicate t14.

---

## 3. Re-confirmation of the earlier UI checks (not a new audit)

### 3.1 O1 — the fine cap comes from the engine

```ts
// App.tsx:20-24
import {
  CENSUS_AUDIT_THRESHOLD,
  CENSUS_FINE_CAP,
  …
} from './game/censusEngine';

// App.tsx:2439 (rite line)
`This filing is doubtful enough to be audited one cycle later: a fine of up to ${CENSUS_FINE_CAP} DA, a mark of suspicion, and one class struck from your name.`

// PolityView.tsx:73-79 (import) and :2596-2598 (docket sentence)
A doubtful declaration is audited one cycle after it is filed: a fine of up to{' '}
{CENSUS_FINE_CAP} DA, a mark of suspicion, and one class struck from your name. A
gated seat may be vacated, but every office you have held stays unlocked.
```

Rendered wording is therefore byte-identical to t14's capture (`…a fine of up to 200 DA…`) while a rebalance of `CENSUS_FINE_CAP` now moves both sites together. **O1 stays closed.**

### 3.2 Copy, one-shot confirm and cancel

- Census: `App.tsx:2430-2464` builds the rite from `censusDocket(campaign)` — assessed sum, declared value, Latin class + gloss, *tributum*, the debt line only when the engine returns `personalDebt > 0`, the projected standing word (`censusTierWord(option.heatAfter)`), and the audit line. Confirm runs `applyCensusDeclaration(prev, choice)` **once** inside `setCampaign`; cancel and Esc only clear `ritePrompt`.
- *Damnatio*: `App.tsx:2466-2513` previews with the pure `applyDamnatio(campaign, id)`, names erased headlines, the retained Witness Chain and reckoning cycle, and the standing/Opposition before → after, then the consequence diff. Confirm runs `applyDamnatio` once; cancel/Esc mutates nothing.
- `RiteOfConsequence.tsx` (00:51:31, untouched) still owns the 500 ms arm delay, `firedRef` one-shot guard, Esc handler and focus trap/restore — so the two-step/cancel behaviour the r1 and r2 browser probes verified is unchanged by construction.

### 3.3 Gating, and the no-numbers rules

- `PolityView.tsx:5257-5269` — the strike button is `disabled={!target.eligible}` (`:5259`), carries the engine's first `reasons[]` string as **visible text** (`:5273`) and as `title` (`:5261`), with `aria-label="Strike <leader> from the archive (150 DA)"`; sub-tabs still come from `getAllowedPolitySubTabsForStage`.
- Heat: `PolityView.tsx:2546` compares `option.heatAfter` with the engine's `CENSUS_AUDIT_THRESHOLD` and `:2585` prints `censusTierWord(option.heatAfter)` — the number itself is never rendered.
- Class: `:2539`, `:2545`, `:2608` pass the class through `censusClassLabel`; no integer is printed.
- `witnessHash`: absent from every rendered branch (the strike ledger shows name, title, cycle, erased-entry count and status).
- Scoped numeric scan: `App.tsx:2430-2515` and the two `PolityView` blocks contain no 150/200/25/70/12 mechanic literal outside style classes; the diff adds none either (the only added §-numbers are the clause references §5.3 / §14.2).

---

## 4. Gates re-run on the settled tree

```bash
npm run lint          # exit 0, no diagnostics
npm test              # tests 958 · pass 958 · fail 0
npm run build         # exit 0, built in 410 ms (only the pre-existing chunk-size advisory)
```

`HEAD` is `d6a205c`; no commit, reset or stash; no product file edited by this review; the only file it writes is this report. The integration round (t12) already ran E2E tier 1 on **these same UI bytes** and reported **80/80**; no E2E copy assertion was touched by the two-string repair, so no E2E re-run was needed here.

---

## 5. Findings and residual risks

**New findings: none.** The earlier observations are unchanged and remain non-blocking; none is reopened by this round:

| ID | Carried from | Status |
| :-- | :--- | :--- |
| O2 | t10 | The UI compares `option.heatAfter` with the exported `CENSUS_AUDIT_THRESHOLD` rather than an engine "wouldAudit" helper; contract-consistent, no duplicated number. |
| O3 | t10 / 07-D1 | `censusDocket.currentClass` is `0`, not `null`, on a *loaded* never-censused save; the UI compensates via `lastCensusCycle === 0` (`PolityView.tsx:2537/2539`), so no player-visible error. |
| O4 | t10 | A disabled strike reason is visible text and `title`, not part of `aria-describedby`; an accessibility polish item. |
| O5 | t10 | The toast-in-updater pattern follows the existing App precedent; no new pattern introduced. |
| O6 | t10 | The heat-only audit verdict cannot know an ended campaign; unreachable through the UI (vetting/due gating and `stepCensus`'s ending guard). |
| R2-R1 | t14 | The copy is still not pinned by the repo suite; a future wording edit could drift untested. |
| R2-R2 | t14 | If `CENSUS_FINE_CAP` is rebalanced, the guides' prose ("up to 200 DA") and the parity row must move with the UI — a docs-plus-parity obligation, not a UI defect. |

**Residual risks carried forward explicitly:** (a) the rendered copy has no in-repo assertion — the evidence for it is the t10/t14 browser probes and this static re-confirmation; (b) the fine-cap rebalance coupling described above; (c) no E2E case asserts the new copy — acceptable because no E2E-asserted label or `data-testid` changed and the integration E2E passed 80/80 on these bytes.

---

## 6. Verdict

**PASS — the UI verdict is re-bound to the settled revision.** `CENSUS_FINE_CAP` is imported and interpolated in both sites, the docket and rite copy are unchanged, the one-shot/cancel behaviour and the gating reasons are intact, heat/class/`witnessHash` remain unrendered, no mechanic value is hardcoded in the touched blocks, and `npm run lint`, `npm test` (958/958) and `npm run build` are green on this exact tree. **This report supersedes `review-ui-r2.md` (t14) for binding purposes**; t10's round-1 PASS and t14's O1 closure stand, and no finding is reopened.
