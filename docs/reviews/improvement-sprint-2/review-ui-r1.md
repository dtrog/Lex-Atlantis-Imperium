# Review round 1 (UI) — Census / fraud legibility and the Chronicle *Damnatio* rite

> **Task:** t10 (review round 1) · **Reviewer:** verifier · **Reviewed task:** t5
> **Date:** 2026-12-13 · **Tree:** `git log -1` = `d6a205c`; reviewed diff = `src/App.tsx` (+91) and `src/components/PolityView.tsx` (+288/−15). No product file was changed by this review; this report is the only write.
> **Verdict: PASS** — no blocking findings, no revision required. Six non-blocking observations are recorded in §5; none contradicts the UI contract.
> **Independence:** I did not write t5. Evidence is the contract (§1.8, §2.7, §4), `impl-ui.md`, the independent verification report `07-verification-report.md`, the diff, and **this review's own headless-Chrome probe** (`/tmp/s2-review-probe.mjs`, exit 0), separate from t5's and t7's probes.

---

## 1. What was reviewed

- `00-sprint-contracts.md` §1.8 (census surface), §2.7 (*damnatio* placement), §4.1–§4.3 (UI obligations), §8 (non-goals), plus the rulings in §0.1.
- `impl-ui.md` (item map, corrections, browser log).
- `07-verification-report.md` §5.4 and §7 (independent UI observation from t7).
- The exact t5 diff: `git diff src/App.tsx src/components/PolityView.tsx` (only these two paths; 364 insertions, 15 deletions).
- `src/components/RiteOfConsequence.tsx` (shared rite, unchanged by t5) and the stage-gating helper `getAllowedPolitySubTabsForStage` (`progressionGuide.ts:220`, unchanged).

No E2E or product file was edited for this review; the probe imports `tests/e2e/app-driver.mjs` read-only, seeds a campaign through the real save payload and loads it through the existing archive modal.

---

## 2. Acceptance verdicts

| # | Acceptance criterion | Verdict | Evidence |
| :-- | :--- | :---: | :--- |
| 1 | Census and *damnatio* reachable through existing screens; the fraud choice prices the immediate **and** delayed consequence before commitment, using engine values without duplicated formulas | **PASS** | `Polity → Offices` "The Lustrum" and `Polity → Chronicle` "The Archive's Sanction" both observed in the browser; 3 cards show declared/class/*tributum* before the choice; the delayed consequence is stated in the shared sentence and per filing; values come from `censusDocket`/engine constants (§3.1) |
| 2 | The *damnatio* seal uses the existing Rite (two-step, one-shot, cancel inert) and the preview states what is erased and what the Witness Chain retains | **PASS** | Rite re-used unchanged (`RiteOfConsequence.tsx:151,160,277-278` one-shot; Esc handler + focus trap); t7 browser run observed the full preview (2 erased headlines, retained seal + cycle 9, standing 45→20, Opposition 70→64), Esc no-op and one-shot confirm (§3.2) |
| 3 | Stage gating and global shortcuts preserved; new controls keyboard reachable and labelled; no engine/state edits or new dependencies | **PASS** | Sub-tabs still come from `getAllowedPolitySubTabsForStage`; the census docket additionally requires `censusDue` (vetting complete); this review's `civis` probe showed all strike buttons disabled with the office reason as visible text; 3 census cards are real `BUTTON`s with `tabIndex 0`, resolving `aria-describedby` and target-naming `aria-label`s; no `keydown`/`data-testid` change in the diff; only App/PolityView modified; `package.json` untouched (§3.3–§3.5) |

---

## 3. Detailed judgment

### 3.1 Census legibility and the fraud choice

**Reachable through existing screens.** The panel is rendered inside the existing `offices` sub-tab above the office grid (`PolityView.tsx:2498-2612`) — no new screen, sub-tab, route or modal. It renders when `censusDocket(campaign).due` **or** `lastCensusCycle > 0` (`:2501`); the second condition is t5's documented correction for the save normalizer (a loaded, never-censused campaign must not claim a recorded class), and it preserves the contract's "standing line when no docket is open" requirement.

**Immediate consequence priced before commitment.** Each card is rendered from the engine docket:

```
HONEST PROFESSIO  Declare 7200 DA  classis secunda · second class  Tributum 360 DA  No audit on this filing · censor noted
LOW PROFESSIO     Declare 4320 DA  classis secunda · second class  Tributum 216 DA  Audit falls on this filing · censor watched
HIGH PROFESSIO    Declare 10800 DA classis prima  · first class     Tributum 540 DA  No audit on this filing · censor noted
```

Nothing is computed in the component: `declaredWealth`, `censusClass`, `tributum`, `personalDebt` and `heatAfter` are `CensusDocketOption` fields; classes are rendered only through `censusClassLabel`. The purse effect is therefore visible per choice, including the high declaration's `personalDebt` line when the purse cannot cover it.

**Delayed consequence priced before commitment.** The panel shows (a) the standing word for the current record and for each filing (`censusTierWord(option.heatAfter)`), (b) a per-filing audit verdict, and (c) the shared sentence: *"A doubtful declaration is audited one cycle after it is filed: a fine of up to 200 DA, a mark of suspicion, and one class struck from your name. A gated seat may be vacated, but every office you have held stays unlocked."* The raw heat number and the stored class integer are never rendered — I confirmed with a seeded heat-40 record: the panel contains no `heat` word and no standalone `40`, only `noted`/`watched`.

**Is the verdict truthful?** Yes for every reachable path. The engine audits when `heat >= CENSUS_AUDIT_THRESHOLD` and the cycle has advanced past the declaration cycle (`censusEngine.ts:419-424`); a declaration always precedes the next advance, and an ended campaign has no next audit. In the heat-40 probe the low filing (heatAfter 70) was flagged "Audit falls on this filing · censor watched" while honest (30) and high (47) were not — exactly the engine's outcome.

**Accessibility and reachability.** The three cards are real `<button type="button">` elements with `tabIndex 0`, visible labels, and `aria-describedby="census-audit-sentence"` resolving to the shared sentence (`PolityView.tsx:2546-2598`); the section is labelled by `lustrum-heading` (`:2504-2512`).

**No duplicated formula.** The only prediction in the UI is `option.heatAfter >= CENSUS_AUDIT_THRESHOLD` (`PolityView.tsx:2545`, `App.tsx:2437`), using the engine's exported threshold; there is no arithmetic, factor or class calculation in either component. See observation O2 for the one place this could be centralised.

### 3.2 *Damnatio* entry point and Rite usage

**Entry point.** The section sits above the existing Chronicle list (`PolityView.tsx:5203-5316`), rendered from `damnatioTargets(campaign)`/`damnatioStrikes(campaign)`; no new screen, route or modal. The rule line interpolates the engine constants `DAMNATIO_COST_DA`, `DAMNATIO_EXPOSURE_DELAY` and `DAMNATIO_STATE_CONTROL_SHIELD`; the ledger prints `sealed — surfaces in cycle N` / `shielded` / `exposed` from `DamnatioStrikeView.status`, and never renders `witnessHash`.

**Gating.** While holding `civis`, this review's probe found all four strike buttons `disabled` and the first refusal reason ("Only the Archivist, the Custos Umbrae or the Imperator may strike a name from the archive.") rendered as visible text in each row, with the same string as `title`; after a strike in the same cycle the buttons print "The Chancery will not strike twice in one cycle." (t7 observation). The office gate is not wired through `actionGating` (correct per contract §2.1) and a temporary authority grant does not unlock it.

**The Rite is the existing one, unchanged.** `RiteOfConsequence` is opened through App's `ritePrompt`; the diff touches neither the component nor its shortcut handling. The rite is:
- **two-step** — confirm is disabled until `ARM_DELAY_MS` elapses (`RiteOfConsequence.tsx:164,275-284`);
- **one-shot** — `firedRef` latches the first confirm so a double click/Enter cannot run the engine twice (`:151,277-278`);
- **cancel-inert** — Esc is captured and calls `onCancel`, focus is restored to the opener (`:174-185,188-203`); App's confirm calls `applyDamnatio`/`applyCensusDeclaration` exactly once and only on confirm.

**Preview is truthful.** App runs `applyDamnatio(campaign, factionId)` **as a pure preview** and builds the rite from the preview payload (`App.tsx:2465-2512`): the engine message (name, 150 DA, reckoning cycle or sealed variant), the erased entries' headlines (or "No entry in the archive names the condemned…"), what the Witness Chain retains and when it surfaces, the leader's standing and the Opposition before → after, then the shared `diffConsequences` lines. The t7 browser run observed exactly those lines and confirmed the post-seal state (influence 45→20, 2 entries erased, lacuna entry, ledger `sealed — surfaces in cycle 9`, once-per-cycle reason, no `witnessHash`, 0 console errors). The preview is not a state mutation: `applyDamnatio` is pure and the same call is re-run on `prev` at confirm.

### 3.3 Stage gating and global shortcuts

- Both surfaces live inside existing sub-tabs whose list still comes from `getAllowedPolitySubTabsForStage` (`PolityView.tsx:456`; helper unchanged at `progressionGuide.ts:220`). `vetting` returns `[]`, so neither surface is reachable before citizenship.
- The census docket additionally requires `censusDue` (vetting complete and the due cycle) or a recorded census; the declaration/refusal path goes through the engine.
- The diff adds no `keydown`/`keyup` listener and changes no shortcut; `git diff` on both files contains no `keydown`, `preventDefault`, `F5` or `data-testid` change. The rite keeps its own Esc handling; t7's browser run exercised `P` pause, `Esc` resume/close and `F5` quick-save against the same tree, and the E2E `baseline_interaction` track is 34/34.

### 3.4 Accessibility of the new controls

| Control | Evidence |
| :--- | :--- |
| Census declaration cards | real `BUTTON`, `tabIndex 0`, visible label, resolving `aria-describedby` (all three checked in the probe) |
| Census section / audit sentence | `section aria-labelledby="lustrum-heading"`; sentence has a stable id referenced by every card |
| Strike buttons | real `BUTTON` with `aria-label="Strike <leader> from the archive (150 DA)"`; disabled state is native; refusal reason is visible text (contract §2.7 requires visible text, not only `title`) |
| Witness Chain ledger / targets | semantic `ul`/`li`; status words are text, not colour-only (colour is a duplicate cue) |
| Rite | existing focus trap, initial focus on cancel, focus restoration, Esc, armed confirm (`RiteOfConsequence.tsx`) |

### 3.5 Scope, non-goals, no engine/state edits, no dependencies

- Changed paths are exactly `src/App.tsx` and `src/components/PolityView.tsx` (364 insertions, 15 deletions). No `src/game/**`, `server.ts`, `docs/**`, `DOCUMENTATION.md`, `tests/e2e/**`, `index.html`, `vite.config.ts` or `package.json` change from t5.
- No new screen/sub-tab/route/modal/theater, no persisted field, no new shortcut, no new `data-testid`; the Chronicle entry markup and its panel classes are preserved (wrapped in an IIFE, entries unchanged).
- No new dependency: `git diff package.json` is empty; the only new imports are engine functions/constants (`censusDocket`, `censusClassLabel`, `censusTierWord`, `CENSUS_AUDIT_THRESHOLD`, `applyCensusDeclaration`, `applyDamnatio`, `damnatioTargets`, `damnatioStrikes`, `DAMNATIO_*`).
- No engine edit is hidden in the UI diff: App/PolityView only read the engine and `setCampaign` with pure engine results.

---

## 4. Findings

**No blocking findings. Verdict: PASS.** No required fix.

There is no defect that would make a consequence illegible, break the rite, bypass a gate or leak a raw engine number. The observations below are polish/robustness notes offered to the integration owner; they are **not** conditions of this review.

---

## 5. Non-blocking observations

| # | Severity | Location | Observation | Suggested polish (optional) |
| :-- | :--- | :--- | :--- | :--- |
| O1 | low | `src/App.tsx:2438`, `src/components/PolityView.tsx:2592-2597` | The fine cap is written as a literal `200 DA` in the mandated audit sentence and in the rite's audit line, while the rest of the numbers are imported (`CENSUS_AUDIT_THRESHOLD`, `DAMNATIO_*`). Contract §1.8 prescribes this sentence verbatim and §4.3 asks not to duplicate constants; the two clauses conflict. The implementation follows the prescribed sentence and is not wrong today. | Import `CENSUS_FINE_CAP` into the sentence so a rebalance cannot leave the copy stale. |
| O2 | low | `src/App.tsx:2437`, `src/components/PolityView.tsx:2545` | The per-filing audit verdict re-evaluates the engine's trigger (`heatAfter >= CENSUS_AUDIT_THRESHOLD`) rather than calling an engine helper. It uses the exported constant and no arithmetic, and it is truthful for every reachable path (a declaration is always followed by an advance). | Add `willAudit(heatAfter)` (or an `audited` field on `CensusDocketOption`) so the predicate lives with the engine. |
| O3 | info | `PolityView.tsx:2501` | The closed/never-censused distinction uses `lastCensusCycle > 0` rather than `campaign.census` because the exhaustive save normalizer always materialises the record. This is t5's documented correction and the right player-facing behaviour; the engine payload's own `currentClass` still returns `0` rather than `null` for a loaded never-censused save (already recorded as D1 in `07-verification-report.md`). | Engine-side semantic tidy-up only; the UI needs no change. |
| O4 | info | `PolityView.tsx:5272-5274` | The disabled strike reason is visible text in the row but is not programmatically associated with the disabled button (`title` + adjacent `<p>`). Native disabled buttons are not focusable, so a screen-reader user meets the reason while reading the list rather than on focus. The contract only requires visible text, which is met. | Add an id to the reason `<p>` and `aria-describedby` on the button (harmless when disabled). |
| O5 | info | `App.tsx:2456-2461`, `:2502-2507` | `showToast` is called inside the `setCampaign` updater. This is the established pattern in App (`sellFamilyMember`, `App.tsx:1791-1796`), the app is not wrapped in `StrictMode`, and the browser runs reported 0 console errors/warnings. | None required; a future refactor could move the toast to a `useEffect` on a result ref. |
| O6 | info | `PolityView.tsx:2545` | The census verdict is an inference from the projected heat only; it cannot know whether the player will ever advance again. For an ended campaign no audit follows, so the card can say "Audit falls" while no advance occurs. No player can be misled in normal play (there is no next cycle to audit in). | None. |

---

## 6. Evidence of this review

| Check | Result |
| :--- | :--- |
| Diff review | exactly `src/App.tsx` (+91) and `src/components/PolityView.tsx` (+288/−15); no engine/server/docs/test changes from t5 |
| Static shortcut/selector audit | no `keydown`/`keyup`/`preventDefault`/`F5`/`data-testid` change in the diff |
| Static constants audit | `CENSUS_AUDIT_THRESHOLD`, `DAMNATIO_COST_DA`, `DAMNATIO_EXPOSURE_DELAY`, `DAMNATIO_STATE_CONTROL_SHIELD` imported; only the contract-mandated fine literal is unimported (O1) |
| Static Rite audit | one-shot latch `RiteOfConsequence.tsx:151,277-278`; Esc capture `:174-185`; focus trap/restore `:156-171,188-203` |
| Browser probe (`/tmp/s2-review-probe.mjs`, exit 0) | seeded cycle 10, recorded `classis quarta` + heat 40: docket open, previous class/standing word, low filing "Audit falls on this filing · censor watched", honest/high clean, assessed + tributum per card, fixed fine/class sentence, no raw heat, 3 real buttons with resolving `aria-describedby`; `civis` Chronicle: all four strike buttons disabled, office reason visible, target-naming `aria-label`s, no `witnessHash`; `assertNoBrowserErrors` clean |
| Browser evidence from t7 (independent of t5) | census panel/rite/Esc/one-shot declaration/standing line; *damnatio* preview (2 erased headlines, retained seal + cycle, 45→20, 70→64), Esc no-op, confirm influence 20 / 2 erased / lacuna / ledger sealed cycle 9 / once-per-cycle reason / no `witnessHash` / 0 console errors |
| Gates (unchanged tree) | t7: `npm run lint` 0, `npm test` 958/958, `npm run build` 0, G4 140/140, E2E 79/80 (1 WebGL flake); no product change since (`HEAD d6a205c`) |

---

## 7. Residual risk

1. **Copy drift.** The new UI strings are not pinned by a unit test (there is no component test harness and `tests/e2e/**` was out of scope). The browser probe is a one-off in `/tmp`; future edits to the fixed sentence or card labels would only be caught by review or a future E2E assertion.
2. **Fine-cap literal (O1)** is the only number in the new copy that is not interpolated; a future `CENSUS_FINE_CAP` change would leave the audit sentence stale until O1 is applied.
3. **Census inference (O2/O6)** is correct today but is duplicated knowledge of the audit trigger; if the trigger ever gains a second condition, the card verdict must move into the engine or be updated with it.
4. **Screen-reader association (O4)** for disabled strike reasons relies on linear reading, not on focus — acceptable under the contract, worth improving if accessibility becomes a release gate.

**Conclusion:** the census/fraud and *damnatio* UI meets its contract: consequences are legible at the moment of choice, the existing Rite is reused properly, gating and shortcuts are intact, and the changes stay strictly inside the UI surface. **PASS for round 1.**
