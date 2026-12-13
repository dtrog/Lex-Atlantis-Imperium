# Review Round 1 — UI (U1, U2, U3)

**Reviewer:** independent quality reviewer · **Task:** t13 · **Round:** 1
**Implemented by:** dev-ui (t9) — the reviewer did not author these changes.
**Contract:** `06-improvement-backlog.md` §3 U1–U3, §4.2, §6, §2.1; `impl-ui.md`; `07-verification-report.md`.
**Tree reviewed:** HEAD `4145777` + pre-existing aether/uncommitted work + sprint changes. Nothing committed or reverted by this review.
**Method:** read the backlog, implementation log, verification report and the full diff of `TitleScreen.tsx`, `RiteOfConsequence.tsx`, `CycleLedgerDigest.tsx`, `suspicionBand.ts`, `App.tsx`, `PolityView.tsx`, `CouncilView.tsx`, `CodexView.tsx`, `HouseholdHubPanel.tsx`, `ImperatorDispositionPanel.tsx`, `SwarmCommandPanel.tsx`, `WarTableView.tsx`, `index.html`; re-ran the gates; attempted E2E. No browser session (E2E environment-blocked — see §2).

---

## Verdict: **needs_revision**

The three items are largely built, wired and coherent: the frame does arrive before the mechanics, the rite is deliberate without being tedious, and the cycle ledger teaches the loop. Two contract gaps must be closed before sign-off:

1. **R-UI-1 (medium, blocks U1 acceptance):** vendor product labels are still **rendered** in normal player-facing success surfaces, including the audience ruling header this sprint touched. The U1 criterion "no vendor product name in player-facing copy outside EnvoyDrawer settings" is therefore not met.
2. **R-UI-2 (medium, blocks U2 backlog step 3):** the rite's consequence list never diffs `atrocityDebts`, so precisely the acts the ritual exists to price (kill slave, terminate/purge lineage) omit the deferred blood-debt they create. The backlog required "roster change, Denarii, dominance, ethical/tyranny/affection, **and any debt**".

Everything else is low-severity follow-up. The systems/narrative work is out of scope for this review.

---

## 1. Gate results (re-run by the reviewer)

| Gate | Command | Result |
| :-- | :-- | :-- |
| Typecheck | `npm run lint` | **PASS** — exit 0, no diagnostics |
| Unit suite | `npm test` | **PASS** — `tests 911 / pass 911 / fail 0` (~3.4 s) |
| Production build | `npm run build` | **PASS** — exit 0, only the pre-existing >500 kB chunk warning |
| E2E | `node tests/e2e/run-e2e.mjs --tier=1 --swiftshader` | **FAIL — environment, reproduced independently** |
| No commit | `git log --oneline -1` | `4145777` (unchanged) |
| Dependencies | `git diff package.json package-lock.json bun.lock` | empty |

E2E output (identical to the verifier's twice-run evidence):
`[E2E] Fatal runner error: Error: CDP WebSocket closed while waiting for Runtime.enable (#1)` — Chrome launches, the CDP socket closes before any page evaluation. **No browser/visual verification was possible**; all UI judgements below are code-read.

---

## 2. Checklist against the review brief

| # | Criterion | Result |
| :-- | :--- | :-- |
| 1 | U1: two registers on the title screen; meta says dystopian-satire; no rendered vendor name outside EnvoyDrawer Settings; audience disabled at `lastAudienceCycle === cycle` with reason + engine refusal; "Dinarii" gone | **FAIL** — all pass except the vendor-name clause (**R-UI-1**) |
| 2 | U2: every listed control opens the rite with no mutation; lines from the same pure action; confirm exactly once; cancel/Esc/backdrop inert; focus trap + keyboard; refused action opens nothing | **PASS** on all seven; consequence completeness gap on debts (**R-UI-2**) |
| 3 | U3: digest on Advance Cycle only; changed values only; suspicion qualitative through the shared helper; Markus tier + purge flag; pre-flight warning; dismissible | **PASS** (see §4 for detail and the modal observation) |
| 4 | Gating contract preserved | **PASS** — `progressionGuide.ts` / `actionGating.ts` untouched; the audience disable is additive, not a forked gate |
| 5 | Global shortcuts | **PASS** — see §5 |
| 6 | Accessibility | **PASS with gaps** — see R-UI-3 |
| 7 | Scope | **PASS** — see §6 |

---

## 3. Findings

### R-UI-1 — Vendor product labels still render in player-facing success surfaces — **medium** — *blocks U1 acceptance*

**Problem.** U1's player-visible effect is "provider names vanish from the fiction"; its acceptance is "no vendor product name in player-facing copy outside `EnvoyDrawer` settings". That is not the case. The provider value is a product label (`server.ts:81` `'OpenAI API'`, `:96` `'OpenRouter (OpenAI-Compatible)'`, `:116` `'Custom OpenAI-Compatible'`, `:131` `'Google Gemini'`), and `/api/audience` returns it as `provider: outcome.providerLabel` (`server.ts:2192`).

Rendered sites (`file:line`):
- `src/components/CouncilView.tsx:781` — audience **ruling header**: `{audienceOutcome.speakerTitle} · ${audienceOutcome.provider}` renders e.g. "The Imperator Throne · Google Gemini" inside the in-world scene. This is a success path, not a System-Voice error clause, and it is in a file this sprint edited.
- `src/components/CodexView.tsx:559` — companion briefing header renders `provider.toUpperCase()` → "· GOOGLE GEMINI (gemini-…)".
- `src/components/CodexView.tsx:847` — Architect judges render `{j.providerLabel} · {j.model}` for each judge.
- `src/components/WarTableView.tsx:192-193` — the news briefing string appends `[GOOGLE GEMINI · gemini-…]`; rendered at `:521-523`.
- `src/components/SwarmCommandPanel.tsx:940-941` — comms messages render `providerUsed.toUpperCase()` (e.g. "GEMINI") as a badge.

**Why the verifier's D1 missed it.** D1 grepped the literal `"Gemini"` and concluded the player-facing copy was clean; these are dynamic values interpolated from the API, so a literal grep cannot see them. `impl-ui.md` §U1's claim ("No rendered vendor product name outside EnvoyDrawer Settings → Secrets") is therefore inaccurate and should be corrected as part of the repair.

**Required fix.** In player-facing success surfaces, remove the provider suffix or map it to in-world vocabulary (e.g. "the First Oracle" / "a foreign intelligence"), keeping the provider detail only where the backlog allows it: `EnvoyDrawer` Settings → Secrets and System-Voice failure parentheticals. CodexView/WarTableView/SwarmCommandPanel are UI-owned files, so this stays inside the UI surface.
**Smallest repair scope:** one display decision applied at five render expressions: `CouncilView.tsx:781`, `CodexView.tsx:559`, `CodexView.tsx:847`, `WarTableView.tsx:192-193`, `SwarmCommandPanel.tsx:940-941`; plus correcting the U1 claim in `impl-ui.md`. No engine or API change.
**Alternative, if the captain wants telemetry retained:** record an explicit backlog exception ("provider labels are System-Voice telemetry on success surfaces") before sign-off. Without one, the acceptance is unmet.

---

### R-UI-2 — The rite omits the deferred atrocity debt the act creates — **medium** — *blocks U2 backlog step 3*

**Problem.** U2's contract says the consequence text must name "roster change, Denarii, dominance, ethical/tyranny/affection, **and any debt**" (`06-improvement-backlog.md` §3 U2 step 3). `diffConsequences` diffs only roster, dinarii, dominance, ethics, tyranny, shadow, aether, dependence/affinity/health/work-rate and substance stock (`src/components/RiteOfConsequence.tsx:47-100`). It never reads `campaign.atrocityDebts`.

That matters because three of the five listed acts deposit a blood-debt that comes due later:
- `killSlave` → `depositAtrocityDebt(..., 'slavery', 35, ...)` (`src/game/slaveEconomyEngine.ts:103-114`);
- `terminateUnfitHeir` → `depositAtrocityDebt(..., 'eugenics', 60, ...)` (`src/game/eugenicsEngine.ts:100-105`);
- `terminateUnfitLineage` → same family (purge/eugenics), plus remains/deeds.

**Reproduced (ad-hoc `tsx` probe, `/tmp`, not committed):** with a cycle-7 campaign holding one slave, `killSlave` preview returns `atrocityDebts: 1` with `dueCycle: 8`, while `diffConsequences` returns only `["Draven is struck from the slave rolls.", "Ethical standing −6", "Tyranny +3", "Shadow +2"]` — no debt line (`HAS_DEBT_LINE false`). The engine test `slaveEconomyEngine.test.ts:168-181` pins the same severity-35/due-cycle-8 debt, so this is a UI omission, not an engine uncertainty: `dueCycle = cycle + 1 + floor(severity / 40)` (`src/game/atrocityDebt.ts:34-45`), so the rite's promise — "the Chancery has entered the following in the ledger before your seal" — currently understates the cost of exactly the irreversible acts it was built for. The player who confirms "Purge the line" is not shown that a eugenics debt falls due in two cycles and will raise Opposition on settlement.

**Required fix.** Extend `diffConsequences` to diff `atrocityDebts` (added count, label, earliest due cycle) into an in-world line, e.g. *"The household will remember: a blood-debt falls due in Cycle 5."* Optionally also note new `deeds` entries. Keep it derived from the simulated `after` state — no re-derived formula. Add a pure test alongside the D7 follow-up so the debt diff cannot regress.
**Smallest repair scope:** `RiteOfConsequence.tsx:47-100` only (plus one test file, optionally `src/game/riteConsequences.test.ts`).

---

### R-UI-3 — Modal overlays: focus can escape the digest/pre-flight, and the rite does not restore focus — **low** — follow-up

The rite traps Tab correctly (`RiteOfConsequence.tsx:166-181`) and focuses "Withdraw the rite" on open (`:148`). `CycleLedgerDigest` and `CyclePreflight` set `aria-modal="true"` and autofocus one button (`CycleLedgerDigest.tsx:131` for the digest; `:213-230` for `CyclePreflight`, which lives in the same file) but do **not** trap Tab, so keyboard focus can move to the HUD/controls behind the full-screen backdrop and activate them. The rite also leaves focus on `<body>` after it closes (no return-to-trigger).
**Required fix (next pass, non-blocking):** shared focus-trap/return-focus helper for the three overlays, or set the background inert while a modal is open. No visual claim can be made either way without E2E.

---

### R-UI-4 — Confirm callbacks close over the captured campaign (verifier D3 restated) — **low**

`App.tsx:1784` (`sellFamilyMember(campaign, kind, id)` then `setCampaign(res.state)`) and `HouseholdHubPanel.tsx:130-131` (`consumeSubstance(campaign, id, target)` then `onUpdate(res.state)`) apply against the state captured when the rite opened. Today this is safe because the overlay blocks every known mutation path, and it has a consistency virtue: the result matches the preview exactly. It is still not structural.
**Required fix (non-blocking):** either functional `setCampaign(prev => …)` with the preview recomputed at confirm, or an explicit invariant comment/guard asserting the campaign reference is unchanged since the prompt opened. Do not change kill/terminate, which already use functional updates.

---

### R-UI-5 — No automated coverage for the two new pure helpers (verifier D7 restated) — **info**

`diffConsequences` and `buildCycleDigest` are pure and testable, but `src/components/` has no test harness and E2E is unavailable. The unit suite cannot catch a regression in either. Suggested: one colocated node:test file (the existing suite can import a `.tsx` helper; `docs.test.ts` already crosses layers), or move the two pure helpers into a UI-owned `.ts` module and test it. Tracked, not blocking.

---

## 4. What passed, with anchors

### U1 — the shell
- **Two registers on the title screen:** in-world epigraph "No citizen stands beyond the Lex… — Chancery of Markus Vellus" (`TitleScreen.tsx:51-56`) directly above the plain line "A work of dystopian satire — the Imperium is the warning, not the ideal." (`:58-62`); footer adds "A WORK OF DYSTOPIAN SATIRE" (`:118-121`, hidden below `md`, but the main line is always visible). Meta + OG descriptions carry "dystopian-satire… the Imperium is the warning, not the ideal" (`index.html:7,9`).
- **Audience cadence:** `audienceSpent = (campaign.lastAudienceCycle ?? 0) === campaign.cycle` (`CouncilView.tsx:194`); submit disabled with the reason in an `aria-live` span and the label "The Court Has Heard You" (`:759-779`); the handler refuses before any provider call (`:301-308`); the engine guard exists behind it (`src/game/audienceEngine.ts:325-335`).
- **Currency:** the remaining `Dinarii` hits are engine identifiers (`bonusDinarii`, `rewardDinarii`, `costDinarii`) that render as "DA"; the player-visible word is "Denarii" (`CouncilView.tsx:812-815`, `:837`).
- **Vendor copy actually fixed:** Codex Architect copy and empty state (`CodexView.tsx:684-690`, `:898-902`), Polity error clauses, Swarm offline notice (`SwarmCommandPanel.tsx:205`) — all now in-world/System-Voice. Only the dynamic label renders remain (R-UI-1).
- The implementation-log deviation (gating wired in App because the mutation lives there) is sound: the mutation owner previews, the visible control passes its callback through, and no engine rule was duplicated.

### U2 — the rite
- **All listed controls wired:** Kill slave (`App.tsx:1748`), Sell heir/spouse (`:1775`), Terminate unfit heir (`:1986`), Purge Unfit Lineage (`:2015`), Dose spouse/heir/slave (`HouseholdHubPanel.tsx:114`).
- **Preview = the same engine call with the same arguments as confirm** (`killSlave`, `sellFamilyMember`, `terminateUnfitHeir`, `terminateUnfitLineage`, `consumeSubstance`), diffed on a copy; no constant is re-derived. `killSlave` returns the input state unchanged when the slave is absent, and the wrapper uses identity to refuse (`App.tsx:1749-1752`); terminate/purge/sell check `ok` before opening.
- **Deliberate but not tedious:** opens unarmed, arms after 500 ms, names every departing person before the numbers, names the act and clause, and states "This act cannot be recalled." Confirm is one-shot via `firedRef` set before `onConfirm` (`RiteOfConsequence.tsx:141-150`, `:236-247`); cancel/Esc/backdrop only clear the prompt (`:154-163`, `:183-188`); focus lands on "Withdraw the rite" and Tab wraps inside the dialog (`:148`, `:166-181`).
- **Reads as the same ritual as the existing `PunishmentCeremony`** without forking its styling; the ledger list is `aria-live="polite"`, so the cost is announced rather than colour-only.
- The only gap is the missing debt lines (R-UI-2).

### U3 — the cycle ledger
- **Snapshot before the pipeline** and a primitive-only diff (`App.tsx:587-592`), because `advanceGlobalCycle` may mutate nested state; `setCycleDigest` occurs **only** in `performAdvance` (`:591`) and every Advance Cycle entry point routes through `advanceCycle` (`App.tsx:1453,2421,2673`; PolityView and WarTableView pass their own `onAdvanceCycle`). No non-cycle action can open it.
- **Only changed values:** rows are pushed only when the delta is non-zero, capped at 8 with a count note (`CycleLedgerDigest.tsx:74-99`); if nothing moved, one honest line: "No entry changed this cycle."
- **Suspicion qualitative, one ladder:** `suspicionBand` (`src/components/suspicionBand.ts:11-16`) is the only band source, and all call sites import it — `ImperatorDispositionPanel.tsx:119`, `PolityView.tsx:1319`, `PolityView.tsx:1395`, `CycleLedgerDigest.tsx:96-97`. No numeric suspicion remains in `src/components`/`App.tsx` (grep of `imperialSuspicion`). This closes verifier D2.
- **Markus standing:** `markusStandingTier(campaign.markusDispleasure)` plus `markusPurgeImminent(campaign)` only (`CycleLedgerDigest.tsx:4-5, 57-58, 100-111`), thresholds owned by the engine (the systems hand-off); raw displeasure never rendered.
- **Pre-flight:** triggers when `tyranny >= 25` or a blood-debt is due next cycle (`App.tsx:596-612`), with "Hold the Line" applying nothing and "Cross the Cycle" applying exactly once.
- **Dismissible:** "Seal the Ledger", Esc, and backdrop close it; the overlay does not pause the campaign and the digest is derived state, never persisted.
- **D6 fixed:** the kicker now reads "Chancery's Ledger · Imperial Cycle" (`CycleLedgerDigest.tsx:165`), matching `docs/gameplay-complete-guide.md:173`.

**Observation (not a defect):** the digest is a full-screen modal that appears after every cycle in which anything moved — which is most cycles. It is dismissible, but the core loop now costs one extra click per cycle. Worth watching in playtest; an inline "ledger" strip or an auto-dismiss timer would preserve the teaching without the cadence cost. Do not change it in the repair round without a captain decision.

---

## 5. Gating, shortcuts and accessibility

- **Gating:** `git diff --stat src/game/progressionGuide.ts src/game/actionGating.ts` is empty. Stage-locked surfaces are untouched, invalid actions keep their disabled-with-reason behaviour, and the new audience disable is an *action availability* condition (engine-enforced) rather than a second gate. **Pass.**
- **Shortcuts:** the global handler still yields F5, 1–4, Space, M; `P` is explicitly ignored while any overlay is open (`App.tsx:1092`) and `Esc` closes rite → digest → pre-flight → save → envoy before pausing (`:1063-1079`). F5/M remain live with an overlay open, which is harmless (save/mute do not mutate the pledge). Both overlays capture Escape on `window` before the App handler's bubble phase; `stopPropagation` in the capture phase means the campaign cannot also pause on the same keystroke, and no path applies a cycle twice. **Pass.**
- **Accessibility:** dialogs carry `role="dialog"`, `aria-modal`, `aria-labelledby`; the rite also has `aria-describedby` and an `aria-live` consequence list; the audience reason is `aria-live="polite"`; no meaning is colour-only (suspicion band is a word; deltas are signed text). Gaps: R-UI-3 (no trap/return-focus on the two newer overlays). **Pass with follow-up.**

---

## 6. Scope audit

| Check | Result |
| :-- | :-- |
| UI-owned files only | **PASS** — new `RiteOfConsequence.tsx`, `CycleLedgerDigest.tsx`, `suspicionBand.ts`; `App.tsx`, `TitleScreen.tsx`, `CodexView.tsx`, `CouncilView.tsx`, `PolityView.tsx`, `HouseholdHubPanel.tsx`, `ImperatorDispositionPanel.tsx`, `SwarmCommandPanel.tsx`, `index.html` |
| `index.html` exception honoured | **PASS** — only `meta description` and `og:description` changed (plus a trailing blank line removed at EOF; cosmetic) |
| No engine / schema edits by UI | **PASS** — the engine changes belong to S1–S3 (`audienceEngine`, `beastLabEngine`, `markusLedger`, `missionPlannerEngine`, `strategyEngine`, `types`, `saveSystem`); the UI only imports `markusStandingTier`/`markusPurgeImminent`, which the systems log records as its own UI-support export (`impl-systems.md` S3 note) |
| No tests/e2e edits by UI | **PASS** — the two modified `tests/e2e` files are the pre-existing sprint-entry diffs (no rite/digest/audience strings in them) |
| No new dependencies | **PASS** |
| No commits | **PASS** — HEAD still `4145777` |

---

## 7. Player-experience judgement (from code, not observation)

- **Does the frame arrive before the mechanics?** Yes. The title screen now pairs the Chancery epigraph with the plain-language satire sentence, and the meta/OG descriptions match. A player cannot reach the first mechanism without seeing both. This is a genuine fix for the sprint's P0.
- **Is the rite deliberate without being tedious?** Yes in structure: one extra confirmation, a half-second arm, the person named before the numbers, and the exact deltas — it reads as a ritual rather than a dialog. It is *not yet fully honest*: for kill/purge/terminate it omits the deferred blood-debt, so the priced moment understates the price (R-UI-2). Fix the debt lines and the rite does what the backlog promised.
- **Does the digest teach the loop?** Yes: it reports only what moved, in-world, with suspicion and Markus standing kept qualitative, and it appears exactly once per settlement. It teaches *what happened*, not *why* (the pre-flight is the only causal warning), and it costs a dismissal each cycle; acceptable for this sprint, worth a playtest read.
- **Does the fiction hold?** Almost: the title, audience cadence and Codex copy now speak in-world; provider labels at the audience ruling header and three other success surfaces still break the fourth wall (R-UI-1).

---

## 8. Not verified (environment)

- Title-screen layout, the rite's visual weight, the digest/pre-flight geometry, focus behaviour in a real browser, and the audience-disabled state have **not** been observed. E2E fails at `Runtime.enable` before any page script executes (reproduced; same as the verifier). All UI claims above are code-read only.
- No live LLM call was made; provider-label evidence comes from the rendering expressions and the server's label/response mapping, not from an observed rendered page.

---

## 9. Required repairs for round 2

1. **R-UI-1** — remove/translate provider labels from the five player-facing success render sites; correct `impl-ui.md` §U1's claim. (UI scope; display-only.)
2. **R-UI-2** — add the `atrocityDebts` diff (and optionally deeds) to `diffConsequences`, with an in-world due-cycle line. (UI scope; one function.)
3. Optional in the same round: R-UI-3 focus containment for digest/pre-flight; R-UI-4 functional confirm; R-UI-5 pure-helper test.

Re-review can be targeted: code-read R-UI-1/R-UI-2 with a focused `tsx` probe for `diffConsequences` (preview contains a debt line for `killSlave`/`terminateUnfitHeir`), plus the three gates. No E2E dependency.

---

*End of review. Verdict needs_revision; blocking findings R-UI-1 and R-UI-2; no engine, test or dependency edits were made by this reviewer.*
