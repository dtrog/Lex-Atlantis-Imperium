# Wave 74 — Player Kinds Review

**Seat 11 · Player Kinds · Wave 74 read-only refresher (task-83) · 2026-12-23.**
Refresher of the Wave 19 seven-kind table (`docs/gamedev-team/wave-19/11-player-kinds.md`, PK-01…PK-07) after
Waves 20–29 landed. Question: per kind, what is the state of the verb loop **today** — is PK-01 closed for real,
is PK-02 still true, did anything regress? Read-only: this seat read source, tests and docs; no Chrome, E2E,
`npm test`, `npm run lint` or `wave:check` was run. Settled ground (seat 03's psychology, seat 04's doctrine,
seat 12's market numbers) is named, not re-argued.

## Verdict

**Pass on the Wave 22 player-addict loop; PK-02 is still the table's broken spine.**

PK-01 is **closed for real**: the sovereign can take Soma/Nectar/Dust through an exact Rite preview
(`src/components/HouseholdHubPanel.tsx:293-302` → `requestDose(id,'player')` `:224-262` →
`consumeSubstance(...,'player')` `src/game/viceEngine.ts:424-435`, +8 habit / −2 ethics), the habit is displayed
(`Your habit N/100`, `:621-623`), withdrawal drifts on the same clock as the household (`stepVice`
`viceEngine.ts:179-197`) and now costs real Aether-grid energy (`playerWithdrawalEnergyCost` `:50-54`, shown at
`HouseholdHubPanel.tsx:624-631`), and `Treat Your Own Addiction (150 DA)` (`:644-653` →
`viceEngine.ts:651-661`) closes the loop. Unit tests pin all of it (`src/game/viceEngine.test.ts:418-526`) and a
dedicated E2E exists (`tests/e2e/player-vice.mjs`). Nothing regressed: every other Wave 19 finding is either
still open in the same shape (PK-03, PK-04, PK-05, PK-06) or partially improved (PK-07 via the in-world city
mood tally). PK-02 **is still true**: all eight high-power features remain `rank >= hegemon`
(`src/game/progressionGuide.ts:289-298`), the Vice tab still hides until `vice_economy` or the Chemist office
(`HouseholdHubPanel.tsx:78-79`), and the guide still never names a single dark verb — including the brand-new,
fully-built player habit loop, which no guided step or objective so much as hints at. The highest-value
remaining gap is therefore not a missing system but a missing sentence: the game built W2-KINDS-01 and then
never told the player it exists.

| Kind | State today (evidence) | Blocking gap |
| :--- | :--- | :--- |
| Sadist | Unchanged since Wave 19: 10 techniques with office gates (`src/game/tortureEngine.ts:36-45`, Aether Coil `infoYield` now 2.0 per Wave 24); discipline rites and arena humiliation gear (Wave 28) give the cruelty a body | Deep verbs Stage-5 + office-gated (PK-02); no regression |
| Vice/crime addict | **Closed.** Take → habit → withdrawal → Aether cost → Treat, all displayed and tested (`HouseholdHubPanel.tsx:293-302`, `:621-653`; `viceEngine.ts:50-54`, `:179-197`, `:424-435`, `:651-661`; `viceEngine.test.ts:418-526`; `tests/e2e/player-vice.mjs`) | PK-02: the loop is invisible until Hegemon/Chemist, and the guide never names it |
| Tyrant | **Partially lit.** `cityMoodLine` prints a live `trust N · fear N · resentment N` tally in the 3D world (`src/game/cityChronicle.ts:41-50`, mounted `ImperiumWorld3DView.tsx:8765`); Codex still shows Tyranny (`CodexView.tsx:1068`) | Fear still has no Polity-side gauge; `computePublicMood` unchanged (`npcSentiment.ts:29-68`) — PK-07 downgraded, not closed |
| Machiavellian | **Receipts, not agency.** Wave 22 added Broadcast Receipts, priced buttons and a State Control meter (`WarTableView.tsx:1376-1389`; `docs/civic-art-direction.md:424`) — real legibility | Operative has **no `targetId`** (`src/game/types.ts:1971-1980`); auto-target pickers unchanged (`operativeEngine.ts:104-124`) — PK-04 open. Domestic technique choice still fake (`propagandaEngine.ts:220-225`) — PK-05 open |
| Eugenicist | Unchanged (doctrine is seat 04's); Wave 22/24/26/29 only rebalanced practica numbers and added psych-state plumbing | Stage-5 gate (PK-02) |
| Ascetic/stoic | Unchanged: `ascetic_jurist` is still a creation-only stat line (`src/game/lifeSimEngine.ts:63`), no vow/self-denial verb anywhere in `src/game` or `src/components` | PK-06 open |
| Role-player/world-builder | Unchanged: `civicRoleTrust` readers are still only the engine, the panel display (`CivicRolePanel.tsx:217-232`) and the Rite preview (`worldRites.ts:314-319`) — no rule, reward or lock consumes trust | PK-03 open |

## Evidence inspected

- **Source read (whole or cited regions):** `src/game/viceEngine.ts` (whole, 704 lines — `playerWithdrawalEnergyCost`
  `:50-54`, `initialViceState` `:56-72`, `stepVice` `:78-266` incl. player drift `:179-197` and comfort-district
  habit `:146`, `consumeSubstance` player branch `:424-435`, `treatDrugAddiction` player branch `:651-661`),
  `src/components/HouseholdHubPanel.tsx` (`:60-137` gate/habit locals, `requestDose` `:224-262`,
  `substanceRow` `:279-315`, Vice & Labs tab `:370-380` + `:615-662`), `src/game/progressionGuide.ts`
  (`:285-298` stage gate, Stage-4 step `:490-533`, all 11 objectives `:558-697`),
  `src/game/operativeEngine.ts` (`:104-124` target pickers, `runOperative` `:127+`), `src/game/types.ts`
  (`Operative` `:1971-1980`, `ViceState` `:2979-2981`), `src/game/tortureEngine.ts` (`:36-45`, `:88-97`),
  `src/game/propagandaEngine.ts` domestic branch `:215-241`, `src/game/npcSentiment.ts:29-68`,
  `src/game/cityChronicle.ts:37-50`, `src/game/civicRoleEngine.ts:1116-1140`, `src/game/worldRites.ts:314-319`,
  `src/game/lifeSimEngine.ts:63`, `src/components/CivicRolePanel.tsx:217-232`,
  `src/components/WarTableView.tsx:1376-1389`, `src/components/ImperiumWorld3DView.tsx:8765`,
  `src/components/CodexView.tsx:1067-1068`.
- **Greps run (read-only):** `playerAddiction` across `src` + `tests` → writers `viceEngine.ts:68/135/146/430/656`,
  readers now include `HouseholdHubPanel.tsx:98` and `saveSystem.ts:824` — **the Wave 19 "written, never read"
  claim is dead**. `targetId` in `operativeEngine.ts` → 0 hits. `civicRoleTrust` readers → engine/panel/preview only.
  `cityMoodLine` consumers → `ImperiumWorld3DView.tsx:8765` only. `Broadcast Receipts`/`propaganda-receipts` →
  `WarTableView.tsx:1376-1389`. `ascetic|vow|temperance|self-denial` over game+components → creation trait only.
- **Tests read, not run:** `src/game/viceEngine.test.ts:418-526` (player take/treat, 20-cycle withdrawal drift to
  cap 100, energy-cost formula `:480-483`, NaN repair `:515-526`), `tests/e2e/player-vice.mjs` (header asserts the
  full take→dry-cycle→treat chain against `vice-player-take-soma`, `vice-player-habit`, `vice-player-withdrawal`,
  `vice-player-treat`).
- **Docs read:** `docs/civic-life-and-quarter.md:358` + `:365` + `:541` (player habit contract, screenshot record,
  E2E record), `docs/family-relationships.md:203`, `docs/civic-art-direction.md:424` (receipts + Vice readout),
  `docs/gameplay-complete-guide.md` recent-wave sections (Waves 20/24/26/28/29 bullets; §stage table `:68`).
- **Screenshot:** `docs/screenshots/player-vice-live.png` could **not** be opened — the seat model declares no
  image input (`read_image` errored). Its contents are taken from the three doc records above, not seen directly.

## Findings

| ID | Sev | Evidence (`file:line` / measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| PK-01 | **closed** | Full loop verified in current source: `Take {Soma\|Nectar\|Dust}` per stock>0 row (`HouseholdHubPanel.tsx:293-302`, testid `vice-player-take-<id>`) → `requestDose(id,'player')` `:224-262` previews the exact `diffConsequences` and re-reads `campaignRef.current` before applying; engine +8 `playerAddiction` / −2 ethics / withdrawal reset (`viceEngine.ts:424-435`); readout `Your habit N/100` (`:621-623`) and `withdrawal N/100 · Aether grid −N energy this cycle` (`:624-631`); `stepVice` drifts the player on the household's own `stepAddiction` clock and charges `playerWithdrawalEnergyCost` only when unsupplied (`viceEngine.ts:179-197`, `:247`); `Treat Your Own Addiction (150 DA)` (`:644-653`) → `treatDrugAddiction('player')` −35, clears withdrawal (`viceEngine.ts:651-661`). Pinned by `viceEngine.test.ts:418-526` and `tests/e2e/player-vice.mjs`; contracted in `docs/civic-life-and-quarter.md:358` and `docs/family-relationships.md:203`. | The vice/crime-addict kind now has a body: a player can get hooked, feel the withdrawal drain the grid, and pay 150 DA to be treated. Exactly the W2-KINDS-01 acceptance from Wave 19, shipped. | Keep. Do not regress the NaN repair (`:135-136`), the unsupplied-only cost, or the preview-before-apply shape. |
| PK-02 | **P1** (still true) | `canAccessStageFeature` still returns `rank >= hegemon` for `vice_economy`, `zersetzung`, `torture`, `eugenics`, `slave_economy`, `shadow_ops`, `asylum`, `news_wire` (`src/game/progressionGuide.ts:285-298`). The Vice & Labs tab still renders only under `canAccessStageFeature('vice_economy') \|\| canUseOffice('chemist')` (`HouseholdHubPanel.tsx:78-79`). The guided path (Stage-4 step `progressionGuide.ts:507-521` and all 11 objectives `:558-697`) names **no** dark verb and **no** dark landmark: the only dark-adjacent words in the whole guide remain "dose a household member, or discipline the house" (`:515`), and no step/objective mentions the Vice tab, `Take Soma`, `Your habit`, the Broker's Scale, the Cadre or the theatre of interrogation. | The one kind whose loop was just closed (vice addict) is also the one most hidden: a pre-Hegemon player with the Chemist office can see the tab but nothing ever told them their own habit exists; a Hegemon gets no signpost either. Every dark kind — sadist, addict, tyrant, Machiavellian, eugenicist, role-player-dabbling-in-dark — spends stages 1–4 (or all 5) with the guide pointing only at civic, arena, dynasty and research objectives. | W2-KINDS-02 below: name the verbs in the guide's existing steps/objectives. Copy-only, no gating change. |
| PK-03 | **P2** (unchanged) | Readers of `civicRoleTrust`/`trustByRole` in current `src`: the engine (`civicRoleEngine.ts:1116`, write `:1301-1328`), the panel meter (`CivicRolePanel.tsx:217-232`, display-only with aria) and the Rite preview diff (`worldRites.ts:314-319`). No gate, cost, reward, dialogue or duty availability reads trust. | Role-player's central meter still has no price. Same repro as Wave 19: tank or max trust; nothing mechanical moves. | As before: one consumer per role at a threshold, authored in `civicRoleEngine.ts`, tested in `civicRoleEngine.test.ts`; or rename the meter to STANDING (no effect). |
| PK-04 | **P2** (unchanged) | `Operative` (`types.ts:1971-1980`) still has no `targetId`; `runOperative` still feeds every role from `firstUnbrokenPrisoner`/`firstNonAlliedNation`/`firstNonSubjugatedNation`/`firstRivalFaction`/`firstEugenicistSubject`/`firstAsylumInmate` (`operativeEngine.ts:104-124`). | The Machiavellian still answers "whom do I break?" with array order. | As before: optional `targetId` on `Operative` (old saves default to first-match), a picker in the existing Cadre row, `Idle — target gone` fallback, unit-tested. |
| PK-05 | **P2** (unchanged) | Domestic branch still applies the identical `dominance +3` / `stateControl +4` for every one of the 8 techniques (`propagandaEngine.ts:220-225`); only `black`/`deepfake` add `shadow +5` / `tyranny +3` afterwards (`:233-241`). Wave 22's receipts/pricing/meter (`WarTableView.tsx:1376-1389`) made the *result* legible but the *choice* still fake: 60 DA White Propaganda = 170 DA Memetic Warfare domestically. | Paying more is still never a decision at home. | As before: band the domestic effect by technique kind; assert variation in a table test. |
| PK-06 | **P2** (unchanged) | `ascetic_jurist` still exists only as a creation trait (`lifeSimEngine.ts:63`, spouse reuse `:905`); grep for vow/austerity/temperance/self-denial over `src/game` + `src/components` still finds no ascetic verb; the trait is still not shown after creation. | The ascetic still has a rules-of-life and a title, but nothing says "ascetic" back. | As before (low-cost): show chosen traits on the character/Codex sheet + one Codex Stoic-path entry; the Vow toggle remains lead-optional. |
| PK-07 | **P2** (partially improved) | New since Wave 19: `cityMoodLine` (`cityChronicle.ts:41-50`) prints a live `trust N · fear N · resentment N` tally (wrapping `publicMoodLine` or falling through to raw `computePublicMood`) and is mounted in the 3D world view (`ImperiumWorld3DView.tsx:8765`) — the fear number is now **readable somewhere**, always, not only at intensity ≥ 60 or cycle % 4. But it is one line in the world HUD: no Polity-side gauge, no alignment-block meter, no colour change; `computePublicMood` itself is untouched (`npcSentiment.ts:29-68`). | Downgraded, not closed: a tyrant can now read fear by walking the city, but the polity surfaces where they actually govern still never show it, and the threshold that hides `publicMoodLine` in briefings still stands. | If the tally survives, surface `computePublicMood`'s three numbers once in the existing alignment display (Codex `:1067-1068` block) — display-only, no new panel. |
| PK-08 | **P2** (new) | The closed PK-01 loop is **undocumented to the player by the game itself**: `progressionGuide.ts` never mentions the Vice & Labs tab or the player's own habit (grep: 0 hits for `Vice`, `Soma`, `habit`, `Broker`); `docs/gameplay-complete-guide.md`'s vice rows cover the market and the tithe but the sovereign-habit contract lives only in `docs/civic-life-and-quarter.md:358` and `docs/family-relationships.md:203` (both correct). | Same repro as PK-02, sharpened: the freshest gameplay in the build is invisible from inside the game. The guide is rendered in-game (Codex → Documentation), so this is a real player-facing gap, not a docs nit. | Folded into W2-KINDS-02. |

### What is already strong (keep, do not regress)

- **The W2-KINDS-01 implementation is exactly what Wave 19 asked for.** Preview-before-apply with a fresh
  `campaignRef` read (`HouseholdHubPanel.tsx:242-244`), the household's own drift clock reused for the player
  (`viceEngine.ts:179-197`), an exported, unit-testable cost function (`:50-54`), NaN repair before the comfort
  district's quiet +1 (`:133-136`), and a treat that refuses when broke (`:649`).
- **The loop is honest at the edges:** a supplied dealer freezes withdrawal (`:181`), a clean sovereign pays
  nothing (`:53`), habit never grows without a dose (test `:452`), and twenty dry cycles cap withdrawal at 100,
  not infinity (test `:506`).
- **Wave 22's propaganda receipts** (`WarTableView.tsx:1376-1389`) and the **city mood tally**
  (`cityChronicle.ts:41-50`) are cheap, display-only legibility wins of exactly the kind this table keeps asking for.
- **The Three Dark Verbes and the closed vice market are untouched** — `worldRites.ts` (822 lines, same offer
  structure), the buy→sell loss (`viceEngine.ts:349`), heat→raid (`:256-263`) all read as in Wave 19.

## Wave-2 task

### W2-KINDS-02 — Signpost the dark path (name the verbs the build already has)

- **Goal:** a player playing stages 1–5 hears, from the game's own guide, that the dark verb loops exist and
  where they live — with priority on the just-closed sovereign habit (`Take Soma` / `Your habit` / withdrawal /
  `Treat Your Own Addiction`), which today has zero in-game signposting.
- **Files (only these):**
  - `src/game/progressionGuide.ts` — (a) extend the Stage-4 Domus-Hub step (`:507-521`) and/or add one Stage-5
    step that names the Vice & Labs tab and the player's own habit in its `detail` copy; (b) add one optional
    objective (e.g. `id: 'brokers_scale'`, done when `civicRole.lastResult` records a Gutter's Cut, or a simple
    `done: (campaign.civicRole?.dutyCycles ?? {})` proxy) naming **The Broker's Scale — The Gutter's Cut** as the
    first predatory civic choice; (c) optionally one Hegemon-step sentence naming the Operative Cadre and the
    theatre of interrogation. Copy-only: no gate, threshold or stage logic changes.
  - `src/game/progressionGuide.test.ts` — assertions that the new step/objective exist at the right stages and
    that the strings name the verbs.
  - One focused E2E extension (the onboarding-guide capture `tests/e2e/onboarding-guide.mjs` or a new
    `tests/e2e/guide-dark-signpost.mjs` on a seeded save) asserting the rendered guide shows the new copy at the
    right stage; + `docs/screenshots/guide-dark-signpost-live.png`.
- **Acceptance:**
  1. At Stage 4 with a household, the guide's Domus-Hub step's `detail` names the Vice & Labs tab and the
     sovereign's own habit (contains "Vice & Labs" and "your own habit" or equivalent authored copy).
  2. `getCampaignObjectives` includes a dark-signpost objective whose `detail` names The Broker's Scale, shown
     while incomplete and absent once done (or done via the agreed proxy).
  3. A Hegemon-stage guide read names at least one of: Operative Cadre, interrogation theatre, Vice & Labs.
  4. `./node_modules/.bin/tsx --test src/game/progressionGuide.test.ts` exits 0; `npm run lint` clean; the
     focused E2E exits 0 and writes the screenshot.
  5. If `docs/gameplay-complete-guide.md` lists guide steps, add the new copy there (docs are gameplay);
     otherwise no doc change.
- **Out of scope:** no gate/threshold/stage change (gating itself is settled design), no new panel or HUD, no
  change to `civicRoleEngine`, `operativeEngine`, `propagandaEngine` or `viceEngine` numbers, no PK-03/04/05/06
  mechanics (those keep their Wave 19 recommendations), no softening of any dark copy.
- **Runner-up / next:** **W2-KINDS-03 — surface the mood triple in the alignment block** (close PK-07 fully:
  display `trust/fear/resentment` from `computePublicMood` beside Tyranny in `CodexView.tsx:1067-1068`,
  display-only, one display test); then **W2-KINDS-04 — targetable operatives** (PK-04) for the Machiavellian.

## Confidence

- **High:** PK-01-closed (engine, panel, tests and E2E read side by side; grep census shows real readers now),
  PK-02 (gate lines and the full guide step/objective list read end to end; grep for dark words over
  `progressionGuide.ts`), PK-03/04/05/06 (same greps as Wave 19 re-run against current source, unchanged shapes).
- **Medium:** PK-07 — `cityMoodLine`'s mounting point and copy verified in source, but whether the line is
  visually discoverable in the 3D HUD was not seen (no screenshot could be opened this wave); PK-08's "invisible
  from inside the game" rests on the guide being the only in-game discoverability channel for these systems,
  which is how Wave 19's evidence framed it.
- **Low (intentionally not scored):** whether the Stage-5 dark verbs feel strong in play (seat 03); eugenics
  doctrine depth (seat 04); vice market and propaganda belief economics (seats 12/13/15). Not re-argued.
- **Unverified (not run / not seen):** no `npm test`, `npm run lint`, `npm run build`, Chrome/E2E or
  `wave:check`; **no screenshot viewed** — `read_image` on `docs/screenshots/player-vice-live.png` errored
  (model declares no image input), so all visual claims rest on the three doc records
  (`docs/civic-life-and-quarter.md:358/:365/:541`, `docs/family-relationships.md:203`,
  `docs/civic-art-direction.md:424`), not on my own eyes; `worldRites.ts` and `tortureEngine.ts` read only in
  the cited regions (structure unchanged from Wave 19); no live play-through, no save loaded, no Hegemon UI
  opened.
- Only file written is this report. No app/tests/git changes.
