# Impl log — UI: the Census docket and the Chronicle *Damnatio Memoriae* (t5)

> **Task:** t5 (implementation, UI) · **Owner:** ui-engineer · **Date:** 2026-12-13
> **Contract:** `docs/reviews/improvement-sprint-2/00-sprint-contracts.md` §1.8, §2.7, §4.1–§4.3.
> **Engine hand-off:** `docs/reviews/improvement-sprint-2/impl-systems.md` §1, §2, §4.7 (t3).
> **Tree:** `git log -1` still `d6a205c`. No commit, reset or stash was made.
> **Baseline before this task (post-t3):** `npm run lint` exit 0, `npm test` **944/944**.
> **After this task:** `npm run lint` exit 0 · `npm test` **954/954 pass, 0 fail** · `npm run build` green.
> **Scope respected:** only `src/App.tsx`, `src/components/PolityView.tsx` and this log. No
> `src/game/**`, `server.ts`, `docs/**` (except this log), `DOCUMENTATION.md`, `index.html` or
> `tests/e2e/**` change. No dependency added. No screen, modal, theater, route, shortcut, saved
> field or engine rule was added.

---

## 0. Item status at a glance

Contract items are taken from §1.8 (census surface), §2.7 (*damnatio* placement) and §4 (UI
obligations). “No code needed” items are listed because the acceptance asks for **every** item to be
accounted for, not dropped.

| # | Contract item | Status |
| :-- | :--- | :--- |
| C1 | Polity → Offices panel **“The Lustrum”**, full width above the office grid, rendered when the docket is due | implemented |
| C2 | The assessed sum (“The Chancery reads: N DA”) | implemented |
| C3 | Three declaration buttons: declared value · class label · *tributum*, plus the short-high `personalDebt` line | implemented |
| C4 | The censor’s standing word (`quiet / noted / watched / marked`) per option and for the current record | implemented |
| C5 | The fixed delayed-consequence sentence, referenced by `aria-describedby` from all three buttons | implemented |
| C6 | Standing line when no docket is open: `Census: classis … · the censor is …` | implemented |
| C7 | Office class gate and re-assumption refusal reach the existing `applicationFeedback` | no code needed — verified App already returns `applyForDoctrinalOffice(...).message` (`App.tsx` `onApplyOffice`); t3 wires both polity call sites |
| C8 | Census close/audit Chronicle rows appear in the existing Chronicle list | no code needed — engine writes `polityChronicle`; verified in-browser |
| C9 | Census briefing appears in the existing `markusBriefing` render | no code needed — engine writes it; the toast also quotes the close message |
| C10 | Confirmation through the existing `RiteOfConsequence`; lines from the engine docket; executes `applyCensusDeclaration` exactly once; cancel/Esc mutates nothing | implemented |
| C11 | No new global shortcut; `P`/`Esc` unchanged; rite keeps its focus trap | honoured, verified in-browser |
| D1 | Polity → Chronicle section **“The Archive’s Sanction”** above the entry list | implemented |
| D2 | Every rival leader with influence and a strike button; disabled button shows the first `reasons[]` string as visible text | implemented |
| D3 | Cost (150 DA) and the exposure sentence in words | implemented |
| D4 | Ledger of strikes: target, cycle, status (`sealed — surfaces in cycle N` / `shielded` / `exposed — the chain remembers`) | implemented |
| D5 | Rite title `Strike a name from the archive`, clause `§5.3 Witness Chain · §14.2 Exemplum Infamiae`, preview = engine result + consequence diff, confirm runs `applyDamnatio` once, cancel/Esc mutates nothing | implemented |
| D6 | The lacuna entry and the erasure are legible in the Chronicle list | no code needed — engine prepends it; verified in-browser |
| D7 | No other component edits (faction cards keep their names) | honoured |
| D8 | No new modal, route or theater; one section in the existing sub-tab | honoured |

**Nothing in the UI contract was deferred.** The contract-deferred extras (paid amendment of a
*professio*, census cadence in the objectives panel, *damnatio* of a predecessor) remain deferred by
§8.1/§8.3 and are not UI gaps; see §5.

---

## 1. Census — item → behaviour before/after → files → route → manual verification

All census state comes from `censusDocket(campaign)` / `applyCensusDeclaration` /
`censusClassLabel` / `censusTierWord`. The component never computes an assessment, a factor,
a class, a *tributum* or a heat value; it only compares the engine’s projected `heatAfter` with the
engine’s exported `CENSUS_AUDIT_THRESHOLD` to say whether this filing would be audited.

### C1–C6 · The docket panel

- **Before:** Polity → Offices opened with the art strip and the office grid; there was no census
  surface anywhere, so the engine’s five-cycle lustrum was invisible and `censusDue` could only be
  satisfied by luck.
- **After:** a full-width `gothic-panel` **“The Lustrum”** sits between the art strip and the office
  grid, inside the existing `offices` sub-tab. It renders when `censusDocket(campaign).due` is true
  **or** when a census was actually recorded (`lastCensusCycle > 0`).
  - Header: `Lex Atlantis · Census · §2.1` + “The Lustrum” + `Docket open · cycle N` / `Docket closed`.
  - Legibility line: the household is read — purse, chattels, beasts, works, active routes, less
    personal debt; the state fiscus is not assessed. Then **“The Chancery reads N DA.”**
  - Previous standing: “No census has yet been taken in your name.” or
    “Last recorded class: classis …” plus “Standing before the censor: quiet/noted/watched/marked.”
  - Three real `<button type="button">` cards (`Honest / Low / High professio`), each showing
    **Declare N DA · class label (Latin + gloss) · Tributum N DA**, the `personalDebt` line only when
    the engine says the purse cannot cover an over-declaration, and a per-filing audit verdict:
    **“Audit falls on this filing · censor watched”** vs **“No audit on this filing · censor quiet”**.
    Audited cards are tinted red; clean cards keep the neutral panel style.
  - Fixed sentence (`id="census-audit-sentence"`, referenced by `aria-describedby` of all three
    buttons): “A doubtful declaration is audited one cycle after it is filed: a fine of up to 200 DA,
    a mark of suspicion, and one class struck from your name. A gated seat may be vacated, but every
    office you have held stays unlocked.” Plus: the declaration is sworn through the Rite of
    Consequence and cannot be recalled.
  - Closed state keeps only the standing line: `Census: classis … · the censor is …`.
- **Files:** `src/components/PolityView.tsx` (imports; `onDeclareCensus` prop; `censusDocket`
  read inside the `offices` IIFE; panel markup).
- **Route:** Polity → **Offices**, above the office grid, at a due cycle.
- **Manual verification:**
  1. `npm run dev`, open the game, complete vetting (or load a vetted save).
  2. Advance until the cycle reaches **5** (first lustrum); the Offices tab now shows The Lustrum and
     “Docket open · cycle 5”.
  3. Read the assessment line, the per-card declared value/class/*tributum* and the audit sentence.
  4. Confirm all three cards are keyboard-reachable (Tab) and that focused cards are the real buttons;
     a screen reader reads the audit sentence through `aria-describedby`.

### C7 · Office class gate / re-assumption

- **Before:** after t3 an unmet census gate appends a sentence to `unmetReasons` and refuses
  re-assumption with `res.message`.
- **After:** no UI code change was needed; the existing application dossier already renders
  `unmetReasons` and `applicationFeedback`, so the census reason and the refusal are player-visible
  in the office dossier.
- **Files:** none (`PolityView.tsx` existing `unmetReasons` / `applicationFeedback` blocks;
  `App.tsx` existing `onApplyOffice`).
- **Route:** Polity → Offices → select a gated rank (4–7), read the requirement block; or attempt to
  re-assume a vacated seat and read the refusal under the form.
- **Manual verification:** with a recorded class below the rank’s minimum, the dossier lists the
  Chancery sentence and the submit button stays disabled; a re-assumption attempt prints the refusal.

### C8–C9 · Chronicle and briefing

- **Before:** the engine already wrote the close/audit rows and the briefing; no UI change.
- **After:** confirmed they surface in Polity → Chronicle and on the Polity header briefing area.
- **Files:** none.
- **Route:** Polity → Chronicle; the closed lustrum row names the declared sum, class and *tributum*.
- **Manual verification:** declare a census, then open Chronicle — a `CIVIC_LIFE` row
  “The Lustrum Closed: …” appears at the top; the toast repeats the engine message.
  Advance one cycle on a doubtful filing: the audit row “Audit of the Lustrum: … struck” appears.

### C10 · The rite (two-step, one-shot, engine lines)

- **Before:** no rite existed for a census; nothing could open it.
- **After:** clicking any declaration card calls `onDeclareCensus(choice)` in `App.tsx`, which finds
  the engine option, builds the rite title `The Lustrum — the professio`, clause
  `Lex Atlantis · Census · §2.1`, and lines straight from the docket:
  assessed sum, declared sum + Latin class + gloss, *tributum*, the `personalDebt` line when present,
  the standing word, and a per-filing audit sentence from `CENSUS_AUDIT_THRESHOLD`. Confirm calls
  `applyCensusDeclaration(prev, choice)` exactly once and toasts the engine message. Cancel/Esc
  closes without touching the campaign.
- **Files:** `src/App.tsx` (`onDeclareCensus` handler on `<PolityView>`; imports from
  `censusEngine`); `src/components/PolityView.tsx` (`onDeclareCensus` prop).
- **Route:** Polity → Offices → any professio card → Rite overlay.
- **Manual verification:** open the rite → verify the ledger lines match the card; press **Esc** →
  the docket is still open and nothing changed; reopen → wait for the arming beat → **Swear the
  declaration** → the docket closes, a toast names the declared sum/class/*tributum*/standing, and
  the standing line remains.

---

## 2. *Damnatio Memoriae* — item → behaviour before/after → files → route → manual verification

All target/eligibility/ledger state comes from `damnatioTargets` / `damnatioStrikes`; the preview and
the seal both come from `applyDamnatio`. The component never re-derives eligibility, costs or
exposure dates.

### D1–D4 · “The Archive’s Sanction”

- **Before:** the Chronicle tab was a flat list of entries; the *damnatio* engine had no surface.
- **After:** a `gothic-panel` section sits above the existing entry list (the list itself keeps its
  old markup and max height). It renders when there are targets or records.
  - Header: `Lex Atlantis · §5.3 Witness Chain · §14.2 Exemplum Infamiae`, “The Archive’s
    Sanction”, badge `Damnatio Memoriae · 150 DA`.
  - Rule line: only the Archivist, the Custos Umbrae or the Imperator may strike; the act costs
    150 DA from purse to fiscus, once per cycle; **the Witness Chain surfaces a strike 4 cycles
    later; under State Control ≥ 70 it stays silent.** (All four numbers are interpolated from the
    engine constants `DAMNATIO_COST_DA`, `DAMNATIO_EXPOSURE_DELAY`, `DAMNATIO_STATE_CONTROL_SHIELD`.)
  - One row per rival leader: name, title, faction, `INFLUENCE n`, and a red
    `Strike the name · 150 DA` button with `aria-label="Strike <name> from the archive (150 DA)"`.
    Ineligible rows render the first engine `reasons[]` sentence as **visible** text and the same
    string as `title`; the button is genuinely `disabled`.
  - Ledger: for every strike record — target name, title, strike cycle, erased entry count, and the
    status word: `sealed — surfaces in cycle N`, `shielded — under total control the chain is
    silent`, `exposed — the chain remembers`. `witnessHash` is never rendered.
- **Files:** `src/components/PolityView.tsx` (imports; `onApplyDamnatio` prop; chronicle block
  converted to an IIFE that reads `damnatioTargets` / `damnatioStrikes`; section markup).
- **Route:** Polity → **Chronicle**, above the entry list, at any playable stage.
- **Manual verification:** open Chronicle; compare each row’s influence with the engine value;
  while holding `civis`, confirm every button is disabled and prints “Only the Archivist, the Custos
  Umbrae or the Imperator may strike a name.”; after one strike in the cycle, confirm every button
  prints “The Chancery will not strike twice in one cycle.” (both observed in-browser, §6.4).

### D5 · The rite and its preview

- **Before:** no surface and no rite.
- **After:** clicking an eligible strike calls `onApplyDamnatio(factionId)`, which runs
  `applyDamnatio(campaign, factionId)` **as the preview**. A refusal returns the engine message and
  the panel shows it in the in-world notice strip (no silent no-op). A success opens the rite with
  title `Strike a name from the archive`, clause `§5.3 Witness Chain · §14.2 Exemplum Infamiae` and
  lines built **only from the preview**:
  1. the engine message (name, 150 DA, reckoning cycle or the sealed variant);
  2. what is erased — the headlines of the entries in the new record’s `erasedEntryIds`
     (`No entry in the archive names the condemned; the lacuna alone will record the strike.` when
     none matched);
  3. what the chain retains — “The Witness Chain keeps the name, the erased entries and your seal —
     and will surface the erasure in cycle N.” (or the sealed/under-control variant);
  4. the immediate fall — the leader’s standing `before → after` and Opposition `before → after`
     (values read from the before and preview campaigns);
  5. the existing `diffConsequences(campaign, preview.state)` lines (Denarii, Ethical standing,
     Shadow, Dominance, …).
  Confirm calls `applyDamnatio` once and toasts the result. Cancel/Esc mutates nothing.
- **Files:** `src/App.tsx` (`onApplyDamnatio` handler on `<PolityView>`; import from
  `damnatioEngine`); `src/components/PolityView.tsx` (`onApplyDamnatio` prop).
- **Route:** Polity → Chronicle → a leader row → Rite overlay.
- **Manual verification:** preview must name the leader, the cost, the erased headlines (or the
  “no entry” sentence), the retained seal and the reckoning cycle; **Esc** leaves influence
  unchanged; confirm drops influence by 25 (or the clamped delta), restores nothing yet, adds the
  lacuna entry, and adds a Witness Chain row.

### D6–D8 · Eruption into the archive, no collateral design

- **Before:** the engine wrote the lacuna; nothing showed it in context.
- **After:** the lacuna row appears at the top of the same Chronicle list (heading “Damnatio
  Memoriae: a name struck from the record”) and the ledger names the sealed strike. No other
  component was touched, so the rival’s name still stands on the Council/world faction cards — the
  archive forgets, the world does not.
- **Files:** none beyond D1.
- **Route:** Polity → Chronicle.
- **Manual verification:** strike a name → the lacuna is the first entry; the Witness Chain ledger
  reads `sealed — surfaces in cycle N`. Advance to cycle N (or load a save at that cycle):
  the ledger flips to `exposed — the chain remembers`, a new chronicle row “The Witness Chain
  Surfaces a Lacuna (§5.3)” appears, and the leader’s influence is restored. With State Control ≥ 70
  at the strike the ledger reads `shielded…` and never surfaces.

---

## 3. Shared UI rules (§4.3)

- **Never rendered:** `heat`, `heatAfter`, the class integer, `witnessHash`. Verified by inspecting
  the rendered panel text: classes appear only as Latin labels, the censor only as a word.
- **No duplicated constants:** every displayed number comes from an engine payload
  (`assessedWealth`, `declaredWealth`, `tributum`, `personalDebt`, `influence`, `exposesOnCycle`,
  `oppositionPower`) or from an engine constant imported for copy
  (`CENSUS_AUDIT_THRESHOLD`, `DAMNATIO_COST_DA`, `DAMNATIO_EXPOSURE_DELAY`,
  `DAMNATIO_STATE_CONTROL_SHIELD`). The audit clause’s fine cap is interpolated from
  `CENSUS_FINE_CAP` (see O1); the remaining copy literals are the Latin/English labels supplied by
  `censusClassLabel` and engine messages.
- **Stage gating:** both surfaces live inside sub-tabs already gated by
  `getAllowedPolitySubTabsForStage` (`offices` and `chronicle` are absent in `vetting`), and the
  census panel additionally requires `censusDue` (which requires `vetting.completed`) or a recorded
  census. No new stage gate or stage-locked surface was added; invalid actions are disabled with a
  visible reason.
- **Shortcuts:** no `keydown` handler was touched. The rite keeps its existing focus trap and Esc
  handling. Browser-verified: `P` pauses, `Esc` resumes/closes the rite, `F5` quick-saves, and
  `1–4`/`Space` combat hotkeys are untouched (no combat code changed).
- **Accessibility:** declaration cards and strike buttons are real buttons with visible labels;
  strike buttons carry a target-naming `aria-label`; the audit sentence has an id referenced by
  `aria-describedby`; disabled strike buttons expose the reason as text (not only `title`); every
  new section has an `aria-labelledby` heading.
- **Stable selectors:** no existing `data-testid`, button label, form id or layout wrapper was
  renamed. The Chronicle entry list keeps its previous panel classes and max height; the Offices
  grid is unchanged below the new panel. No `tests/e2e/**` edit was needed.

---

## 4. Corrections and decisions recorded at implementation time

Per the contract’s own rule (“the code wins; record the correction”), these are the only deviations:

1. **`lastCensusCycle === 0` is treated as “never censused”.** `saveSystem`’s exhaustive normalizer
   always writes a `census` object on load (default `{lastCensusCycle: 0, censusClass: 0, …}`), so
   `Boolean(campaign.census)` is true even for an old save that never saw a lustrum. Rendering from
   that alone made a loaded, never-censused campaign claim “Last recorded class: capite census”.
   The panel therefore uses `docket.lastCensusCycle > 0` to decide whether a census was actually
   recorded, matching the engine’s stated grandfather semantics (“`lastCensusCycle: 0` = never
   gated”). Engine untouched; verified in-browser with a never-censused seeded save (§6.4).
2. **The per-filing audit warning compares `heatAfter` with `CENSUS_AUDIT_THRESHOLD`.** The censor
   word alone cannot carry the risk: `watched` covers 50–74, and 50 is the audit threshold, so a
   `watched` filing is audited while a `noted` one is not. The UI compares two engine values (both
   exported by `censusEngine`) and prints only words — no formula and no heat number. Verified with
   a heat-40 record: the low filing showed “Audit falls on this filing · censor watched”, the
   honest/high filings showed “No audit on this filing · censor noted”.
3. **The *damnatio* preview extends the contract’s `[res.message, ...diffConsequences]`.** The
   shared diff does not know rival influence, Opposition or erased chronicle ids, and the acceptance
   requires the preview to state what is erased and what the record retains. Three lines were added
   from the preview record/state (erased headlines, retained seal + reckoning cycle, standing and
   Opposition before → after); the shared `diffConsequences` lines follow unchanged.
4. **The docket cards use “Honest / Low / High professio” as visible labels.** The contract does not
   name the button copy; these labels map to the engine’s `honest | low | high` choices and keep the
   Latin register.
5. **No per-option link to the rite’s own audit line was added beyond the card verdict.** The rite
   repeats the exact audit sentence for the chosen filing; the card summary and the shared sentence
   are the pre-commitment surface.

---

## 5. Deferred (contract-deferred, recorded not dropped)

These are out of UI scope by `00-sprint-contracts.md` §8.1/§8.3 and were **not** built:

1. A paid amendment of a filed *professio* (`CENSUS_AMEND_FEE`, `amendCensusDeclaration`) — captain
   ruling 3; post-playtest idea only. The docket has no amendment control.
2. Census cadence in the objectives panel / `getGuidedNextStep` — pinned by demo-walkthrough tests.
3. *Damnatio* of a predecessor (dead sovereign) — needs a canon decision; only rival leaders ship.
4. A new census screen/sub-tab, a `censor` office, a Senate/lectio, equestrian grade, land register,
   per-cycle wealth tax, RNG audit or objectives-panel work — contract cut lines.

No §1.8/§2.7/§4 item is deferred: all are implemented or explicitly “no code needed” above.

---

## 6. Verification

### 6.1 Commands (this tree)

```bash
npm run lint
# exit 0, no diagnostics (tsc --noEmit)

npm test
# tests 954, pass 954, fail 0 (baseline after t3: 944; docs/server added the rest)
# censusEngine.test.ts 15/15, damnatioEngine.test.ts 13/13, saveSystem 35/35 all green

npm run build
# vite build: 161 modules transformed; dist/assets/index-*.{js,css} emitted; built in <1s
# (only the pre-existing >500 kB chunk-size advisory)
```

### 6.2 What these commands prove for this task

- `lint` proves the new components/props are type-correct against the shipped engine API, including
  the optional `census` / `damnatio` fields and the union-typed choices.
- `npm test` proves the engine contract this UI reads is green (no UI unit harness exists; `npm test`
  only globs `src/game/*.test.ts`, and no test file was edited).
- `build` proves the production bundle compiles with the new components and imports (no circular
  import or missing export at bundle time).

### 6.3 “Fails without the change”

- Without the panel, `PolityView` has no `censusDocket` read and no `onDeclareCensus` prop, so the
  contract’s declaration surface does not exist and the prop is missing from `App` (typecheck).
- Without the Chronicle section, `damnatioTargets`/`damnatioStrikes` are unused and no strike can be
  started; `onApplyDamnatio` is missing from the props (typecheck).
- Without the App handlers, no rite lines exist and neither engine action can be reached from the
  UI; the build still succeeds but the acceptance behaviours are absent (verified in-browser before
  and after, §6.4).

### 6.4 Real-browser verification (headless Chrome via the existing E2E `AppDriver`, no test edits)

The production build was driven through `tests/e2e/app-driver.mjs` (imported read-only; the test
suite was not modified). A deterministic campaign was seeded through the real Save/Load path:
vetted, cycle 5, `dinarii 2000`, `custos_umbrae`, `census` absent, Astrid Lindholm at influence 45.

**Census (fresh docket):**
- Panel present: heading `The Lustrum`, `The Chancery reads 7200 DA.`, “No census has yet been taken
  in your name.”
- Cards: Honest `7200 DA · classis secunda · Tributum 360 DA · No audit · censor quiet`;
  Low `4320 DA · classis secunda · 216 DA · No audit · censor noted (heat 40)`;
  High `10800 DA · classis prima · 540 DA · No audit · censor quiet`. Three buttons with
  `aria-describedby="census-audit-sentence"`.
- Rite: title `The Lustrum — the professio`; lines read `The Chancery reads 7200 DA. / You declare
  7200 DA — classis secunda (second class). / Tributum: 360 DA. / The censor's standing after this
  filing: quiet. / No audit falls on this filing as it stands.`
- **Esc** closed the rite and the docket stayed open; confirming produced the toast
  `You declared 7200 DA — classis secunda (second class); the tributum is 360 DA and the censor is
  quiet.` and the panel collapsed to `Docket closed / Census: classis secunda · the censor is quiet.`

**Census (doubtful filing, seeded `heat 40` at cycle 10):**
- Low card: `Audit falls on this filing · censor watched`; honest and high: `No audit on this
  filing · censor noted`; the low rite repeated the exact audit sentence. This is exactly the
  “standing word alone is not enough” case that motivated correction §4.2.

**Damnatio:**
- Section present with 4 rival leaders, influence values, `150 DA` badge and the exposure sentence
  (`surfaces a strike 4 cycles later; under State Control ≥ 70 it stays silent`); all four strike
  buttons enabled for `custos_umbrae` with 2000 DA.
- Rite preview lines: engine message (`… struck from the record (150 DA). The Witness Chain will
  surface the lacuna in cycle 9 …`), `No entry in the archive names the condemned; the lacuna alone
  will record the strike.`, `The Witness Chain keeps the name, the erased entries and your seal —
  and will surface the erasure in cycle 9.`, `… standing falls from 45 to 20; the Opposition it fed
  falls from 70 to 64.`, plus `Denarii −150 DA`, `Ethical standing −8`, `Shadow +3`.
- **Esc** left influence at 45; confirming produced influence 20, the ledger row
  `struck in cycle 5 · 0 entries erased — sealed — surfaces in cycle 9`, the lacuna entry
  `Damnatio Memoriae: a name struck from the record`, and the engine toast.
- After the strike every strike button was disabled and printed “The Chancery will not strike twice
  in one cycle.” in visible text (screenshot).

**Stage gating:** with a `civis` office (no archive authority), all four strike buttons were
`disabled` and each row printed the office reason as visible text; the section still rendered in the
Chronicle sub-tab available to that stage, and the Offices docket rendered at the due cycle.

**Global shortcuts:** `P` paused (`body[data-state="paused"]`), `Esc` resumed (`playing`), `F5`
quick-saved with its toast. No `1–4`/`Space` path was touched.

**Cleanliness:** completed headless runs reported **0 console errors and 0 exceptions**. (Headless
Chrome dropped its CDP socket intermittently in this sandbox on long scripts; each run that completed
reported clean logs, and the same surfaces were re-verified in shorter runs.)

---

## 7. Files changed by this task

- `src/App.tsx` — imports `CENSUS_AUDIT_THRESHOLD`, `applyCensusDeclaration`, `censusClassLabel`,
  `censusDocket`, `censusTierWord`, `applyDamnatio`; `onDeclareCensus` and `onApplyDamnatio` handlers
  passed to `<PolityView>`; no other App behaviour changed.
- `src/components/PolityView.tsx` — census/damnatio engine imports; two new props
  (`onDeclareCensus`, `onApplyDamnatio`); the “The Lustrum” panel in the Offices sub-tab; the
  “The Archive’s Sanction” section above the Chronicle entry list (entry markup unchanged).
- `docs/reviews/improvement-sprint-2/impl-ui.md` — this log.

No `src/game/**`, `server.ts`, guide/doc, `DOCUMENTATION.md`, `index.html`, `tests/e2e/**`,
`package.json`, saved-field, shortcut or persisted-id change; no commit/reset/stash.

---

## 8. Player-route manual test script (for the verifier)

1. `npm run dev` → open `http://localhost:3000`.
2. Start or continue a campaign with vetting completed (a loaded vetted save is fine).
3. Advance to the first lustrum (`+ Cycle` until **cycle 5**).
4. **Polity → Offices**: the “The Lustrum” panel shows the assessed sum, three professio cards with
   declared value · Latin class · *tributum*, the censor word, a per-filing audit verdict, and the
   fixed audit sentence. Tab through the cards.
5. Open a card → the Rite lists the same engine numbers; press **Esc** → nothing changed. Reopen and
   **Swear the declaration** → toast + docket closes to `Census: classis … · the censor is …`.
6. For a doubtful filing: file a low declaration twice (or load a save with `heat` ≥ 40) → on the next
   docket the low card reads “Audit falls on this filing”; the rite repeats it. Advance one cycle
   → the audit row appears in the Chronicle and a gated seat may fall to `civis` while unlocked
   offices stay unlocked.
7. **Polity → Chronicle**: “The Archive’s Sanction” lists the four rival leaders with influence and
   `Strike the name · 150 DA`. Without Archivist/Custos Umbrae/Imperator every button is disabled and
   prints the office reason; with one, open a strike.
8. The rite preview names the leader, the 150 DA cost, the erased headlines (or the “no entry”
   sentence), the retained Witness Chain seal + reckoning cycle, the standing/Opposition fall and the
   consequence diff. **Esc** changes nothing.
9. Confirm → influence falls by 25 (clamped), the lacuna is the first Chronicle entry, and the
   Witness Chain ledger reads `sealed — surfaces in cycle N`. Advance to cycle N → the ledger flips
   to `exposed — the chain remembers` and a “The Witness Chain Surfaces a Lacuna (§5.3)” entry appears.
   With State Control ≥ 70 at the strike, the ledger reads `shielded…` and never surfaces.
10. Verify `P`, `Esc`, `F5` and the combat hotkeys behave exactly as before.

## O1 — Fine-cap literal (repair, t13)

Replaced the literal “200 DA” with `${CENSUS_FINE_CAP} DA` in the fixed audit sentence (`PolityView.tsx`, `id="census-audit-sentence"`) and in the rite’s audit line (`App.tsx`), importing `CENSUS_FINE_CAP` from `censusEngine`; wording, labels and testids are otherwise unchanged, and no other census/*damnatio* mechanic literal remains in those blocks. Evidence: `npm run lint` exit 0 · `npm test` 958/958 pass · `npm run build` green.
