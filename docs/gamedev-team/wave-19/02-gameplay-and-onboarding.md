# Wave 19 — Gameplay + Onboarding Review

> **Seat:** Gameplay + Onboarding · **Wave:** 19, review only · **Date:** 2026-12-22
> **Question:** Does the first ten minutes and the guide chain work now? Walk stage → guide → anchor → action →
> result → next for a new player in code and copy; find where it still misleads, dead-ends, or dumps into 2D
> chrome. Check the W17 acceptance items and the assertions in `tests/e2e/onboarding-codex-handoff.mjs`.

## Verdict

**Conditional pass — W17 made the research gate honest and made the Domus CTA land, but the loop breaks one step
later, at the exact moment the player becomes a Citizen.** The freshly sealed Citizen's banner reads *Walk the
Civic Quarter as Citizen / Enter the Civic Quarter*; clicking it only scrolls and flashes the top of the 3D page
(`App.tsx:444–458, 957–959`), while the only controls that can start a duty — `CivicRolePanel`'s `Take Post`
cards — are rendered below the 80 vh canvas. Worse, the two milestones the same Citizen is shown are *Open a
civic research lane* (→ Civic Instruments panel with "No instrument for this role", all three cards locked) and
*Break ground on a power plant* (its own copy: "An Aether Coil is the Steward's charge; research Promethium
Bloom"). Every newly-vetted Citizen sees two goals their role cannot perform.

**What works.** Role-gated research is enforced in three independent places — the objective flag
(`progressionGuide.ts:303–305, 604–615`), the App handler with a toast (`App.tsx:913–919`), and the War Table
button (`WarTableView.tsx:1118–1124`) — with unit coverage (`progressionGuideLayers.test.ts`). The Domus CTA
genuinely lands: the W17 capture shows the House & Lineage tab active and the heir card's `ATLANTIS MÄDCHEN`
button inside the viewport, and the guide's eligibility predicate is the same `hasMadchenPotential` the button
renders with. The four-drill Mädchen arc is real engine behaviour, not copy: `MADCHEN_TRAINING_CYCLES = 4`,
`stepMadchenTraining` increments each cycle and graduates with a reward (`madchenEngine.ts:13, 88–125`), called
from the cycle pipeline (`strategyEngine.ts:4484`).

**How the first ten minutes actually walk (by source, not a run).**

| Moment | Banner / guide says | What the CTA really does | Does the next step show? |
| :--- | :--- | :--- | :--- |
| Vetting, start | *Answer Examinator-III (0/4 Inquiries)* / `Face Examinator-III` (`progressionGuide.ts:321–327`) | `spotlightWorld3D()` scrolls/flashes `[data-testid="world3d-view"]`; it does **not** call `approachExaminator` | Only via a second, identically-labelled button in `vetting-approach-hint` (`VettingSpeechOverlay.tsx:272–282`) |
| Four inquiries → duel | Overlay duel bubble / `Enter the Regula Octava Duel` | Launch combat → win → `applyCombatOutcome` → `completeVettingDuel` (auto-seals) (`strategyEngine.ts:4032`, `polityEngine.ts:1319–1330`) | Battle summary's role reveal lists the three new duties; `settleCombat` returns to `world3d` (`App.tsx:1856–1862, 1877–1893`) |
| Citizen, fresh | *Walk the Civic Quarter as Citizen* / `Enter the Civic Quarter` (`progressionGuide.ts:343–355`, no anchor) | `spotlightWorld3D()` only; duty cards are after the canvas (`ImperiumWorld3DView.tsx:7582–7583, 8311–8321`) | **No** — nothing in view starts a duty |
| Citizen, after one duty | *Take Post I — <title>* / `Take Post I` (`progressionGuide.ts:361–372`, no anchor) | Same world-top flash; no auto-expand, no focus on the next ready duty | Only inside the panel, which you are not taken to |
| Citizen, milestones | *Open a civic research lane* / `Open Civic Instruments`; *Break ground on a power plant* / `Open the Civic Quarter` | First lands on the all-locked instruments panel (`CivicInstrumentsPanel.tsx:52, 136, 157`); second flashes the world top | **No** — both are dead ends for a Citizen |
| Domus, eligible heir | *Send her to the Atlantis Mädchen* / `Open Her Heir Card` | Anchor scrolls `domus-heir-card` to centre with the lineage tab selected (capture; E2E asserts it) | Yes — `ATLANTIS MÄDCHEN` is in view |
| Domus, after enrolling | Guide flips to *The Mädchen are drilling* (`progressionGuide.ts:449–467`) but sits above the scrolled viewport | Clicking the button turns it into a read-only `Mädchen camp 0/4` label; no toast on success (`App.tsx:3545–3552`, `PolityView.tsx:4450–4464`) | Copy says "Cross another cycle"; player must find the sidebar / Polity `Advance Cycle` |
| Domus, drilling | *The Mädchen are drilling* / `Open the Heir Card` | Anchor lands on the heir card, which shows only the static `Mädchen camp n/4` text | Same as above — no in-card action |

**Highest-value fix:** make the Citizen / Magistrate duty banner CTA land on the performable duty card, not the
top of the 3D page (W2-GP-01 below).

## Evidence inspected

- `docs/gamedev-team/REPORT_TEMPLATE.md` (report contract: five frozen headings, severity ladder P0/P1/P2,
  Wave-2 fields), `docs/gamedev-team/wave-13/00-synthesis.md` (origin of W2-GP-01: the guide ignored
  Instruments, Hub, Mädchen and opened the Tech Tree for every role), `docs/gamedev-team/LEARNINGS.md` (tail:
  W17 notes, the acknowledged open item "Citizen milestone list still includes `Open Civic Instruments` as a
  clickable objective", "guide has no anchor into individual office panels yet", W2-DOMUS-GPU-01 and
  W2-GUIDE-CODEX-01 still open).
- `src/game/progressionGuide.ts` (688 lines): `deriveProgressionStage` 141–185; allowed theaters 187–208;
  allowed Polity sub-tabs 231–245 (`vetting` → `[]`, `citizen` →
  `['overview','citizens','offices','chronicle']`); `hasResearchInstrument` 303–305; vetting guided 315–334;
  citizen guided 340–372; magistrate 401–413; Domus guided 416–500 (drilling 449–467, eligible 470–483, hub
  486–498); `getCampaignObjectives` 537–674 — vetting 550–556, civic_duty 560–566, first_arena 570–578,
  first_research 604–615, power_plant 617–624, skills 649–655; sort + `nextObjectives` 668–688 (incomplete,
  done-asc then priority-asc).
- `src/game/progressionGuideLayers.test.ts` (165 lines): research gate for vetting/citizen/scientist; Domus
  eligible → `domus-heir-card`; drilling `2/4` → `domus-heir-card`; graduate → `household-hub-panel`; no-heir
  step has no anchor. No anchor assertion for any citizen or magistrate step.
- `src/components/CampaignObjectivesPanel.tsx` (128 lines): stage-safe `next` filtered with `canAccessObjective`
  and sliced to 4 (39–48); `primaryObjective` built from `guided` without `opensTechTree` (47–57); guided CTA
  `data-testid="guided-next-step-cta"` (76–81); milestones toggle shown for every stage except `vetting`
  (82–91); `next.slice(0, 2)` rendered (96–118); `Milestones {done}/{total}` uses raw totals from
  `nextObjectives` outside the stage filter.
- `src/App.tsx` (working tree, modified): `spotlightVettingTrial` 424–438; `spotlightWorld3D` 444–458;
  `GUIDE_ANCHORS` 460 (`household-hub-panel`, `domus-heir-card`, `civic-instruments` — nothing for duties or
  offices); `scrollGuideAnchor` 467–478 (40 × 60 ms retry, `block: 'center'`); `handleSelectObjective` 909–962
  (tech-tree gate 913–927, out-of-stage fallback 929–933, polity branch with `spotlightVettingTrial` 948–952,
  world branch 956–959); `onEnrollMadchen` 3545–3552; `settleCombat` return theater 1856–1862; panel mounted
  once, above every theater, at 2742–2747.
- `src/components/ImperiumWorld3DView.tsx`: `world3d-view` root 7478; `VettingSpeechOverlay` mounted only when
  not completed 7588–7596; canvas `ref={containerRef}` `h-[80vh] min-h-[600px] max-h-[980px]` 7582–7583; dossier
  / roster grid; `CivicRolePanel` + `CivicInstrumentsPanel` rendered only after that grid and only when
  `vetting.completed` 8311–8324; in-world civic post dossier action scrolls to `civic-role-panel` 8187–8209;
  three walkable "Civic Post I/II/III" pickables 1313–1337, 2880–2882.
- `src/components/CivicRolePanel.tsx` (484 lines): `civic-role-panel` 134; expand-from-parent effect 80–90;
  `civic-next-step` / `civic-next-duty` / `civic-advance-cycle` row 250–300 (rendered only when a same-cycle
  `lastResult` exists, 122–125); `civic-duty-start-<id>` 376.
- `src/components/CivicInstrumentsPanel.tsx` (330 lines): `civicInstrumentForRole` lookup 52; `'No instrument
  for this role'` 136; `isActive` 157; research/licensing/trade cards all render locked for a non-instrument
  role; `src/game/civicInstruments.ts:78–90` maps only archivist → research, envoy → licensing, steward → trade;
  `src/game/civicRoleEngine.ts:891–902` maps `aspirans`/`civis` → `citizen`, and Archivist, Scientist, Chemist,
  Psychiatrist, Eugenicist, Libitinarius → `archivist` (so the W17 office list in the copy is correct).
- `src/components/VettingSpeechOverlay.tsx` (552 lines): far state `vetting-approach-hint` 251–290, second `Face
  Examinator-III` → `onFocusAgent` (approachExaminator) 272–282; near states / duel bubble;
  `vetting-seal-bubble` 526–540 with **no button** ("Return to the Polity to review the trial record").
- `src/components/PolityView.tsx`: heir card `data-testid="domus-heir-card"` 4348; `Atlantis Mädchen` button
  4450–4458; enrolled read-only label 4459–4464; `Domus {campaign.dynasty.houseName} Peristyle Courtyard` 4000;
  `vetting-trial-panel` (read-only docket) 1019. `src/game/lifeSimEngine.ts:890` seeds `houseName: \`Domus
  ${surname}\``, hence the doubled caption.
- `src/components/FieldManualModal.tsx` (117 lines): `nextObjectives(campaign, 5)` with no stage filter 27;
  buttons call `onSelectObjective(objective)` 77–84.
- `src/components/WarTableView.tsx:1118–1124` — `Research Tech Tree` button rendered only when
  `hasResearchInstrument(campaign)`.
- `src/game/polityEngine.ts`: `finalizeCitizenshipIfReady` 1203–1240; `completeVettingDuel` 1319–1330;
  `src/game/madchenEngine.ts`: `MADCHEN_TRAINING_CYCLES = 4` 13, `hasMadchenPotential` 27–36, `enrollInMadchen`
  62–83, `stepMadchenTraining` 88–125; `src/game/strategyEngine.ts:4023–4033` (vetting win →
  completeVettingDuel), `4484` (cycle training).
- `tests/e2e/onboarding-codex-handoff.mjs` (317 lines, untracked in the working tree): header 1–12;
  local-storage seed 81–152; Domus landing assertions (lineage tab `aria-selected='true'`, card or hub and the
  `Atlantis Mädchen` button inside the viewport); Citizen block 232–312 (`clickButtonByText('^Milestones
  \\d+/\\d+$')`, collects visible buttons carrying class `border-[#4A3E33]`, asserts none matches `/Open the
  Tech Tree/i`, clicks each with `sleep(420)`, asserts `tech-tree-modal` absent, `clickedMilestones.length >=
  1`).
- Screenshots read with the image viewer: `docs/screenshots/onboarding-domus-guide-live.png` (1440×900; banner:
  "SEND HER TO THE ATLANTIS MÄDCHEN … four drills make a Mädchen", `OPEN HER HEIR CARD`, `MILESTONES 1/9`; 3D
  Imperium tab selected); `docs/screenshots/onboarding-domus-cta-landing-live.png` (1440×900; DOMUS & LINEAGE
  (GEN 1) selected, AEMILIA CORVUS heir card with `ATLANTIS MÄDCHEN`, the banner scrolled out of view above, and
  the caption "Domus Domus Corvus Peristyle Courtyard" under the left plate).
- `docs/civic-life-and-quarter.md`: guide/research contract 17–20, 186, 313–323, 399–402. Nothing was executed:
  no Chrome, no E2E, no unit suite, no lint/build (per the brief). All behaviour statements below are read from
  source and copy.

## Findings

| ID | P | Evidence | Impact / repro | Recommended fix |
| :--- | :--- | :--- | :--- | :--- |
| GP-01 | P1 | Citizen guided steps carry no anchor: `progressionGuide.ts:343–355` (fresh citizen, "Enter the Civic Quarter") and `361–372` ("Take Post I — …"); `GUIDE_ANCHORS` has only `household-hub-panel`, `domus-heir-card`, `civic-instruments` (`App.tsx:460`); world3d objectives only call `spotlightWorld3D()` (`App.tsx:958`, 444–458 → `scrollIntoView` on `[data-testid="world3d-view"]`, `block: 'start'`). The duty controls (`CivicRolePanel`) mount after the landmark bar, the `h-[80vh] min-h-[600px]` canvas and the dossier/roster grid (`ImperiumWorld3DView.tsx:7582–7583, 8311–8319`). | Fresh Citizen after the Regula Octava win: banner says *Enter the Civic Quarter*; the click lands at the top of the 3D page, already near the scroll position the player returned to, flashes a border for 1.6 s, and shows no duty, no camera move and no mention of the three in-world Civic Posts. The only working routes are (a) scroll past the canvas to an unlabeled panel, or (b) click a Civic Post in the canvas → read its dossier below the canvas → `world3d-entity-action` → scroll to the panel (`ImperiumWorld3DView.tsx:8187–8209`). The same applies to every "Take Post N" banner and to the Magistrate "Open Civic Duties" step (`progressionGuide.ts:411–412`). This is the first thing a new Citizen does after the role reveal. | Add a duty anchor: put `civic-role-panel` in `GUIDE_ANCHORS`, add `anchor: 'civic-role-panel'` (or a validated duty id, e.g. `civic-duty-<id>`) to the citizen/magistrate guided steps and the `civic_duty` objective, and have the landing auto-expand the next ready duty (`CivicRolePanel` already supports `focusDutyId`, 80–90). Cover with unit + E2E assertions on the landing element. |
| GP-02 | P1 | For a non-research role `first_research` still enters the objective list with a research title (`progressionGuide.ts:604–615`: *Open a civic research lane* / `Open Civic Instruments` / `anchor: 'civic-instruments'`), and `power_plant` (617–624: *Break ground on a power plant*, "An Aether Coil is the Steward's charge; research Promethium Bloom for a 50% output jump", `Open the Civic Quarter`, no anchor) is also published. Both are priority 2 and both are stage-safe at Citizen (`theater: 'world3d'`, `canAccessObjective` 221–229), so with `civic_duty` done they are the **only two** buttons the Citizen milestone drawer renders (`CampaignObjectivesPanel.tsx:96`). A Citizen role's `activeInstrument` is `null` → badge "No instrument for this role", all three cards locked (`CivicInstrumentsPanel.tsx:52, 136, 157`; `civicInstruments.ts:78–90`; `civicRoleEngine.ts:891–902`). | Every newly-vetted Citizen who opens *Milestones* sees two calls to action their role cannot fulfil. `Open Civic Instruments` lands on a panel with zero usable controls; the long detail text explains an Archivist office exists, but the title promises a research lane and the CTA names the panel, not the requirement. `Open the Civic Quarter` scrolls to the world top (no anchor) and its text names a Steward charge and a technology. W17 deliberately stopped the Tech Tree opening but kept the objective *advertised*; `LEARNINGS.md` records this as an accepted open item. | Either publish `first_research` only when `hasResearchInstrument(campaign)` (or when the player can reach an Archivist office this cycle) or re-title it honestly (*An Archivist office unlocks research* / `Open Offices`); gate `power_plant` on Steward instrument or rewording it as an office goal. Extend the research unit test from "opensTechTree is false" to "non-research roles are not offered a research-lane objective". |
| GP-03 | P2 | `onEnrollMadchen` (`App.tsx:3545–3552`) plays a click and calls `enrollInMadchen`; a failed call shows a toast, a successful one discards `res.message` ("`<name>` joins the Atlantis Mädchen.") and only plays the seal sound. The button becomes a read-only span `Mädchen camp 0/4` (`PolityView.tsx:4450–4464`). After any anchored CTA the banner sits above the viewport because `scrollGuideAnchor` uses `block: 'center'` (`App.tsx:472`) — visible in the W17 landing capture — so the guide's switch to *The Mädchen are drilling* is off-screen. | Click `ATLANTIS MÄDCHEN` in the landed heir card: the only in-place changes are the button text turning into a label and a sound; no toast, no "next: cross a cycle" note, no scroll to the banner. The new drilling step's own CTA (`Open the Heir Card`, `progressionGuide.ts:463–466`) returns to a card containing no action for an enrolled heir; progress requires the left-sidebar / Polity `Advance Cycle` button, which only the off-screen banner copy mentions. | Surface the success message as a toast or inline notice, re-show the banner when the guide step changes (sticky `Next step` chip or scroll it into view after an action), and give the drilling step a real action (`Advance Cycle` button or `anchor` plus a "Training" control), not just a pointer back to a read-only card. |
| GP-04 | P2 | The vetting banner's `Face Examinator-III` (`progressionGuide.ts:322–327`, `theater: 'world3d'`) reaches the world branch (`App.tsx:956–959`), which only calls `spotlightWorld3D()`; it never calls `approachExaminator`. The overlay's far state says "Approach him in the 3D world to face the Trial of Spirit" and offers a **second** button also labelled `Face Examinator-III`, which calls `onFocusAgent` (`VettingSpeechOverlay.tsx:251–290`), and only then shows the bubble. | A new player clicks the banner's *Face Examinator-III*, gets a page scroll/border flash and a new card asking them to click *Face Examinator-III* again. Works, but the guide's verb (`Face`) is not what the click did; anyone who reads the overlay text as instruction ("Approach him") may look for keyboard walking instead of pressing the button. | Have `handleSelectObjective` dispatch the same approach for the vetting objective (e.g. after switching to world3d, call the world's `approachExaminator` path or a small event/handler shared with the overlay), or relabel the banner CTA to *Go to the Examinator* and keep the approach button as the single verb. |
| GP-05 | P2 | `FieldManualModal` lists `nextObjectives(campaign, 5)` without `canAccessObjective` (`FieldManualModal.tsx:27, 77–84`). `first_arena` (*Open the Arena*, `politySubTab: 'arena'`, priority 1) is the first incomplete objective for a Citizen and for a vetting-stage player. `handleSelectObjective` allows the `polity` theater but `safeSub` is `null` because `arena` is not in the allowed sub-tabs for those stages (`progressionGuide.ts:239–243`; `App.tsx:934–953`); in vetting it falls into `spotlightVettingTrial()` (`App.tsx:950–952`), which targets `[data-testid="vetting-trial-panel"]`, the read-only docket in `PolityView.tsx:1019`. | Open **Manual** as a fresh Citizen and click *Open the Arena* (first agenda item): the screen switches to Polity → Overview with no sub-tab change, no toast and no arena control — a silent dump into 2D chrome. As a vetting-stage player the same click lands on the read-only Polity docket while the banner still says *Face Examinator-III*. The App's fallback is also the only caller of `spotlightVettingTrial`, so that helper exists to mask this leak rather than to serve the guide. | Apply `canAccessObjective` inside `FieldManualModal` (or filter `nextObjectives` itself for UI consumers) and replace the silent `setTheater('polity')` fallback with a toast + redirect to the nearest allowed step; then delete the `spotlightVettingTrial` fallback or point it from a real vetting objective. |
| GP-06 | P2 | `PolityView.tsx:4000`: `Domus {campaign.dynasty.houseName} Peristyle Courtyard`, while `houseName` is seeded as `Domus ${surname}` (`lifeSimEngine.ts:890`). Visible in the W17 landing capture as "Domus Domus Corvus Peristyle Courtyard". `docs/civic-life-and-quarter.md:313` claims the Domus label already uses `houseShortName` and "never *Domus Domus Corvus*". | The guide's flagship landing screenshot carries a doubled house name in the caption of the first plate, directly under the anchored heir card; the "current contract" doc says the bug is gone. | Wrap `campaign.dynasty.houseName` in `houseShortName(...)` at `PolityView.tsx:4000` (the import already exists in the world view; check `PolityView`), or render a static `Domus {short} Peristyle Courtyard`; add a string assertion and re-capture the landing screenshot. |
| GP-07 | P2 | `docs/civic-life-and-quarter.md:323` says the E2E "checks that the only milestone buttons are **Enter the Civic Quarter** and **Open Civic Instruments** and that clicking either never opens `tech-tree-modal`". The test (lines 232–312) instead collects visible buttons whose className includes `border-[#4A3E33]`, skips only `Hide milestones` / `Field manual`, never asserts the label set, never clicks the guided CTA and never checks where a milestone lands; `sleep(420)` is shorter than `scrollGuideAnchor`'s 120 ms + 40 × 60 ms = 2.52 s retry budget (`App.tsx:469–477`). The Citizen seed sets `civicRole.lastResult = { dutyId: 'e2e_duty', … }` (lines 128–131) — an id no real duty has — which skips the real fresh-citizen state; with that seed the two listed buttons are actually `Open Civic Instruments` and `Open the Civic Quarter` (`first_research` + `power_plant`), and the banner CTA is `Take Post I — …`. The Domus block never clicks `ATLANTIS MÄDCHEN`, so the `action → result → next` legs are untested; the test header (lines 4–12: "top milestones are the research lane and the power plant") is more accurate than the guide. | The W17 test proves (A) one anchored landing and (B) the absence of `tech-tree-modal` after milestone clicks. It cannot catch GP-01/GP-02/GP-03: it never observes a duty CTA, a post-enrolment state, or the locked instruments landing. The doc — which is rendered in-game as the Codex — overstates what was verified, and `LEARNINGS.md`'s "Citizen milestone list still includes `Open Civic Instruments` as a clickable objective" reads as intended when the click lands on a panel the role cannot use. | Rewrite the B block around a real fresh-citizen seed (no `lastResult`): assert the guided CTA lands `civic-role-panel` + first duty in view; assert that any listed milestone either performs a legal action or is not listed as actionable. Add A's next leg (click `Atlantis Mädchen`, expect an accessible confirmation and the drilling guide in view). Correct line 323 of the guide to match the assertions actually made. |
| S-01 | Strength | Research gate at three layers: `hasResearchInstrument` → `civicInstrumentForRole(currentCivicRole(...).id)?.id === 'research'` (`progressionGuide.ts:303–305`); `opensTechTree: researchInstrument` (604–615); `App.tsx:913–927` re-checks and toasts; `WarTableView.tsx:1118–1124` hides the button. Office → role → instrument chain agrees (`civicRoleEngine.ts:891–902`, `civicInstruments.ts:78–90`); `progressionGuideLayers.test.ts` covers vetting/citizen/scientist and the War Table tests cover the stage allow-list. | A non-research role cannot open the Tech Tree from the guide, milestone strip, Field Manual or War Table; an Archivist office gets `Open the Tech Tree` (unit-tested). No regression found in this gate. | Keep the gate; only fix the *advertisement* (GP-02). Add a Field Manual assertion to the same unit test so the un-filtered modal cannot regress it. |
| S-02 | Strength | Domus anchor: `anchor: 'domus-heir-card'` (`progressionGuide.ts:470–483`), `GUIDE_ANCHORS` + `scrollGuideAnchor` (`App.tsx:460–478`), card `data-testid="domus-heir-card"` (`PolityView.tsx:4348`) and button rendered under the identical `hasMadchenPotential(heir).potential` predicate (4450 vs `progressionGuide.ts:470`); enrolment re-checks in `enrollInMadchen` (`madchenEngine.ts:62–83`). W17 capture: lineage tab selected, heir card centred, `ATLANTIS MÄDCHEN` visible; E2E asserts the same. | Clicking *Open Her Heir Card* arrives where the copy says it will; the guide never points to a Mädchen button that the card does not render (male heir or low grit → falls through to the Hub step). This part of the W17 acceptance item is met. | None. Keep the shared predicate; extend the same pattern to duties (W2-GP-01). |
| S-03 | Strength | 4-drill arc is engine truth: `MADCHEN_TRAINING_CYCLES = 4` (`madchenEngine.ts:13`); `stepMadchenTraining` increments `trainingCycles` and `combatLevel` per cycle and graduates at 4 with a DA + crowd-favour reward (88–125), invoked from `advanceGlobalCycle`'s chain (`strategyEngine.ts:4484`); the drilling step prints the live `n/4` count and tells the player to cross a cycle (`progressionGuide.ts:449–467`). | A patient player who presses `Advance Cycle` four times reaches *graduate → Domus Hub* (`progressionGuide.ts:486–498`), matching the unit test for the hub anchor. No off-by-one or wrong threshold found. | None; only make the "cross a cycle" action reachable from the step (GP-03). |
| S-04 | Strength | Duel win auto-seals: `applyCombatOutcome` for `vetting_duel` calls `completeVettingDuel` (`strategyEngine.ts:4023–4033`), which calls `finalizeCitizenshipIfReady` (`polityEngine.ts:1203–1240, 1319–1330`): adds `civis`, sets `completed: true`, pays 120 DA, +2 dominance, +1 skill point. `settleCombat` then builds the role reveal from the new role and returns the player to `world3d` (`App.tsx:1856–1862, 1877–1893`). The guide's odd `Seal Citizenship Record` branch (`progressionGuide.ts:330–333`) is therefore only a tampered/partial-save state in normal play. | No manual "seal" step exists to miss, and the summary names the three duties the new role carries — a strong hand-off into Citizen life. | None; optionally delete the unreachable *Seal Citizenship Record* title/cta so the guide never promises a duel CTA to someone who has already won it. |

### The W17 acceptance items, item by item

- **GuideAnchor whitelist + anchored landing after tab switch.** Implemented (`App.tsx:460–478`), proven for
  `domus-heir-card` by the capture and the E2E. `civic-instruments` exists as a target but is the wrong target
  for a Citizen (GP-02). No anchors exist for the duty deck or office panels, which is where the new player's
  loop actually stalls (GP-01).
- **Domus / Mädchen guidance.** Copy, eligibility and drill count are correct and engine-backed (S-02, S-03).
  The loop leg "result → next" is unproven and weak in the UI (GP-03): enrolment is silent apart from a label
  swap and the banner is out of view.
- **Role-gated research and Tech Tree.** The gate is real and layered (S-01). The "intended refusal" is
  behavioural only: the objective is still titled and listed as a research lane for non-research roles and lands
  on an all-locked panel (GP-02).
- **Evidence in `tests/e2e/onboarding-codex-handoff.mjs` and the guide's report of it.** The test asserts less
  than `civic-life-and-quarter.md:323` says (GP-07); the uncovered spots are exactly the three P1/P2 findings
  above.

## Wave-2 task

**W2-GP-01 — The Citizen's Next Step must land on a performable duty, not the top of the 3D page.**

- **Goal.** When the banner shows *Walk the Civic Quarter as …* / `Enter the Civic Quarter`, *Take Post N — …* /
  `Take Post N`, or (Magistrate) *Open your duty docket* / `Open Civic Duties`, one click must end with the role
  panel and the next ready duty card inside the viewport, expanded and ready to answer — on the first click,
  without the player scrolling past the canvas or hunting for a Civic Post.
- **Files.** `src/game/progressionGuide.ts` (extend `GuideAnchor` / guided steps and `civic_duty` objective with
  the duty anchor or a `focusDutyId` hint for the citizen + magistrate steps at 343–372, 401–413, 560–566);
  `src/App.tsx` (`GUIDE_ANCHORS` 460, `scrollGuideAnchor` 467–478, `handleSelectObjective` world branch 956–959
  — carry the focus into the world); `src/components/ImperiumWorld3DView.tsx` (accept the requested focus and
  pass it to `CivicRolePanel` at 8313–8319); `src/components/CivicRolePanel.tsx` (reuse the existing
  `focusDutyId` effect, 80–90, and scroll the expanded `civic-duty-<id>` card into view);
  `src/game/progressionGuideLayers.test.ts` (anchor assertions for both citizen steps and the magistrate step);
  `tests/e2e/onboarding-codex-handoff.mjs` (new part C).
- **Acceptance.** (1) With a fresh-citizen save (no `lastResult`), clicking `guided-next-step-cta` leaves
  `[data-testid="civic-role-panel"]` and the first `[data-testid="civic-duty-start-<id>"]` within the viewport
  within 3 s, and the duty's choices are expanded. (2) Same for the *Take Post N* step after a seeded sealed
  duty and for a Magistrate-stage save. (3) The banner's CTA text and the landed duty belong to the same role
  and the same next-ready entry as `civicRoleDuties(campaign)` computes. (4) Existing Domus anchor tests and the
  research-gate tests are unchanged and pass; no new selector is invented outside the `GUIDE_ANCHORS` whitelist
  pattern. (5) Part C asserts the landing (not merely the absence of `tech-tree-modal`) and runs the real
  fresh-citizen state, not a `lastResult: 'e2e_duty'` stub.
- **Out of scope.** Retitling/removing the research or power-plant milestones (GP-02), the Domus enrolment
  feedback (GP-03), the vetting double-click (GP-04), the Field Manual filter (GP-05), the doubled house name
  (GP-06), any layout redesign of the world page or new anchor for offices, and any docs/guide rewrite beyond
  the test and code touched here.
- **Runner-up.** **W2-GP-02 — Stop advertising the research lane (and the Steward power plant) to roles that
  cannot use them**: publish `first_research` only when `hasResearchInstrument` (or re-title to *An Archivist
  office unlocks research* → `Open Offices`) and gate or reword `power_plant`, then make the research unit test
  assert objective visibility, not only `opensTechTree: false`. Smaller change and it removes a guaranteed dead
  end from the only two milestones a new Citizen sees, but it fixes the side drawer rather than the primary
  next-step loop.

## Confidence

- **Read, not run.** Everything above comes from source, unit tests, the E2E source, the checked-in captures and
  the guides. Per the seat brief I did not start Chrome, run any E2E, run the unit suite, lint or build. The
  figures in the lead's brief (2,215 unit tests, 23 focused E2Es, W17 freezing at 2,210 / 22) are taken on trust
  and not re-verified.
- **High confidence.** The three-part research gate (S-01); `hasResearchInstrument` false for `citizen`
  (`civicInstruments.ts:78–90` + `civicRoleEngine.ts:891–902`); the absence of any anchor on the
  citizen/magistrate steps and the whitelist (`progressionGuide.ts:343–372, 401–413`; `App.tsx:460`);
  `CivicRolePanel` mounting after the canvas (`ImperiumWorld3DView.tsx:7582–7583, 8311–8319`); the doubled
  `Domus Domus …` caption (`PolityView.tsx:4000` + `lifeSimEngine.ts:890`, also visible in the capture); Duel
  win auto-sealing via `completeVettingDuel` → `finalizeCitizenshipIfReady`.
- **Medium confidence (timing/layout not measured live).** How much of `CivicRolePanel` is outside the first
  viewport on the 1440×900 target: read from the 80 vh / min 600 px canvas plus bar and grid, not from a fresh
  capture. Whether a returning player is literally at scroll-top when `Enter the Civic Quarter` is clicked after
  the duel summary (the flash is still the only visible effect either way). Exact test run ordering behind the
  E2E label set (inferred from the sort at `progressionGuide.ts:671–674` and the stable order of the objective
  literals: `first_research` 604 before `power_plant` 617, both priority 2).
- **Screenshot age.** Both captures are dated 2026-12-22 06:44; `ImperiumWorld3DView.tsx` was modified at 07:38
  (Wave 18 textures), so I rely on code for the world page. The W17 work is currently in the working tree: `git
  status` shows `M` on `src/game/progressionGuide.ts`, `src/App.tsx`,
  `src/components/CampaignObjectivesPanel.tsx`, `src/components/ImperiumWorld3DView.tsx`,
  `docs/civic-life-and-quarter.md`, and the onboarding test + captures are untracked.
- **Unverified / not attempted.** Real browser focus/scroll behaviour, screen-reader behaviour, viewports below
  1440×900, whether the in-world Civic Posts are legible/discoverable from the overview camera, and the actual
  pass/fail of any check (none was run here).
- **Only file written is this report.**

