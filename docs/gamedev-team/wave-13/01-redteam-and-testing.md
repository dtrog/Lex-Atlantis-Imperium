# Wave 13 — Redteam + Testing Review

**Seat:** Redteam + Testing.
**Snapshot:** HEAD `73c8ba8` + the 16-path working tree present at 04:56 (Wave 9 Civic Instruments, Wave 10 War Table return, Wave 11 eugenics theatre, Wave 12 Domus pets + ceremonies).
All line numbers are for that snapshot.

## Verdict

**Conditional pass — the build is green and the theatre is real, but the new stage narrates outcomes it never learned, and the tests that should catch that cannot fail.**
`npm run lint` is clean and `npm test` reproduces **2,173 pass / 0 fail**; the four Domus captures do show a real three.js chamber, and every engine commits before the overlay opens.
What stops a clean pass:
(1) the full-screen copy for adultery and discipline is fixed regardless of the engine result — a *caught* affair still ends `No one saw.`, a *backfired* discipline still says `The lesson is entered in the ledger of the house.`;
(2) the tests meant to pin this are source-regex wiring tests, a lucky-seed-only E2E and the tautological `grievance >= 0`;
(3) the E2E still relaunches Chrome after three ceremonies to dodge a WebGL-context problem this wave fixed in only 2 of 14 renderer-owning components.
No P0/P1 was found; every item below is P2/P3.
Grades: test-truth **D**, ceremony truth **P2**, build health **pass**.

## Evidence inspected

**Commands (actual):**
- `npm run lint` → exit 0.
- `npm test` → exit 0; `tests 2173 / pass 2173 / fail 0 / cancelled 0 / skipped 0 / duration_ms 44879`. This matches `docs/civic-life-and-quarter.md:289`.
- `node scripts/gamedev-wave.mjs --wave 13` → PASS (9 reports checked, 0 issues; 00-synthesis.md not yet present).
- No browser E2E was run: they write `docs/screenshots/*.png`, outside this report's single-file write scope, and need Chrome.

**Docs read:**
- `docs/gamedev-team/README.md` (61 lines) — Wave-13 row present; no Waves 9–12 result rows; Wave 8 row 2,148 tests / 14 E2Es.
- `docs/gamedev-team/REPORT_TEMPLATE.md` (86) and `wave-4/01-review.md` (style reference).
- `docs/gamedev-team/LEARNINGS.md` tail — ledger ends at Wave 8.
- `docs/civic-life-and-quarter.md` — Wave-12 `:281–291`, Civic Instruments `:221`, War Table/§V `:360–366`.
- `docs/civic-art-direction.md:339` — Wave-12 paragraph.

**Source read in full:**
- `src/game/domusCeremony.ts` (164), `src/components/DomusCeremony3D.tsx` (514).
- `src/components/CivicInstrumentsPanel.tsx` (330), `src/game/domusPets.ts` (96).
- `src/game/domusCeremony.test.ts` (146), `src/game/domusCeremonyWiring.test.ts` (53), `src/game/domusPets.test.ts` (112).
- `tests/e2e/domus-ceremonies.mjs` (533), `tests/e2e/war-table-return.mjs` (125).

**Source read in slices:**
- `src/App.tsx` — domus handlers 2689–2703, 2796–2812, 2827–2842, 2982–2999; render 4725–4727; civic callbacks 3919–3970; `launchCombatMission` 1074–1104; `handleConcludeCombat` 1745–1816; theater clamp 633–639; `visibleTheaters` 2174; WarTableView 4002+.
- `src/components/HouseholdHubPanel.tsx` — brawl/dose 126–190; pets 419–476; predicates 59–61.
- `src/game/spouseDynamics.ts` 276–317, 358–430; `slaveEconomyEngine.ts` 132–160; `familyLifeEngine.ts` 587–650; `viceEngine.ts` 347–446, 628–644.
- `src/game/attributes.ts` 60–80; `diceRoll.ts`; `progressionGuide.ts` 133–211; `actionGating.ts` 157–191; `tavernEngine.ts` 200–228.
- `src/components/PolityView.tsx` — spouse notice 4164, adultery 4172, slave buttons 4773–4796.
- Tests: `saveSystem.test.ts` 128–137, 835–860; `overhaulAcceptance.test.ts` 397–416; `worldFirstOnboarding.test.ts` 53–59; `eugenics-cinematic.mjs` 1–80 only.

**Diff inspected:**
- Working tree: `App.tsx` (+72/−22), `HouseholdHubPanel.tsx` (+48), `domusCeremony.ts` (+7), `BeastBreeding3D.tsx:275` and `EugenicsExperiment3D.tsx:906` add only `renderer.forceContextLoss();`, plus the four new Domus files.
- `src/components/DiceRollOverlay.tsx` still exists but is no longer imported by App.

**Images viewed with `read_image`:**
- `docs/screenshots/domus-office-live.png` (1440×900) — dais, laurel, seal, ledger `APPLICATION FEE −110 DA`, `ETHICS 0`, `TYRANNY 0`.
- `docs/screenshots/domus-dose-live.png` — table, goblet, vial; ledger `ETHICS −3`, `TYRANNY 0`.
- `docs/screenshots/domus-adultery-live.png` — curtained bed, petals; `THE WITNESS — No one — yet`, `LUCK CHECK 99 / 100`.
- `docs/screenshots/domus-discipline-live.png` — stool, rod, fasces; `LUCK CHECK 46 / 100`.
- All four show the beat line and the disabled `THE RITE IS IN PROGRESS…` close.

**Throwaway probes (only `/tmp/w13probe/`, tsx):**
- Reproduced the E2E seed with `createInitialCampaign`, then called the real `attemptAdultery`, `disciplineSpouse` and `domusCeremonyCopy`.

**Probe outputs (the four branches):**
- Adultery, cycle 1 (E2E seed): roll `0.9881794720…` → engine `A secret offspring is born: Bastard of Aelia.`; ceremony `No one — yet`, `… No one saw.`, `LUCK CHECK 99 / 100`.
- Adultery, cycle 2: roll `0.4144398819…` → engine `Your adultery has been discovered.`, grievance 40; ceremony unchanged (`No one — yet`, `… No one saw.`), `LUCK CHECK 42 / 100`.
- Discipline, grievance 0, cycle 1: roll `0.4512807676…` → `The household is brought to heel — Livia Corvus's grievance eases.`, grievance 0; `LUCK CHECK 46 / 100`.
- Discipline, grievance 0, cycle 3: roll `0.1445847449…` → `Your discipline backfired — Livia Corvus is now content.`, grievance 18; ceremony `… kneels. The lesson is entered…`, `LUCK CHECK 15 / 100`.

**Code searches:**
- `new THREE.WebGLRenderer` → 14 component files; `forceContextLoss` → 2 of them.
- `returnTheater` → only `src/App.tsx`.
- `announceDomusCeremony(` → 4 App sites + 2 Hub functions.
- `dosed` → only `domusPets.ts` and `HouseholdHubPanel.tsx`.

## What is strong (keep)

- **The theatre is real 3D, not a reskin.** `DomusCeremony3D.tsx` builds four distinct sets with articulated rigs, shadows, dust and one accent light; the captures show them.
- The shared-renderer idea (`:32–44`) and the two `forceContextLoss()` additions in sibling theatres point the right way.
- **State is committed before the stage.** Engines run in `App.tsx` / the Hub first, then `announceDomusCeremony` fires; the overlay is pure presentation with no save/AI side effects.
- The old `DiceRollOverlay` is retired from App, so no double-presentation remains.
- **`domusPets.ts` is a clean pure module** (96 lines, 5 unit tests: tamed-only listing, stock spend, dose record, refusals, no-mutation).
- **`CivicInstrumentsPanel` is properly presentational** — every count, price, lock and outcome comes from `civicInstruments.ts` + the real engines, and the App callbacks return the engines' own messages.
- **`domus-ceremonies.mjs` is a genuine end-to-end path**, not a smoke test: it seeds through the Save/Load flow, drives five real handlers (Legifer application, slave dose with the consequence confirm, spouse adultery, spouse discipline, slave Work Harder), asserts the mounted hints/testids, screenshots the third beat, closes through the real button and asserts persisted `currentOfficeId`, `drugAddiction`, `workRate` after a browser relaunch.
- **The fresh green is reproducible:** `npm test` 2,173/0 and lint clean on the dirty tree; the count matches the docs.

## Findings

| ID | Sev | Evidence (`file:line` or measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| F-01 | P2 | `src/game/domusCeremony.ts:55–142` branches on `kind` only; `DomusCeremonyScene` (`:13–28`) has no outcome field. `spouseDynamics.ts:276–317`, `:358–430` produce the real outcome. Probe (E2E seed, cycle 2): adultery roll `0.4144398…` < 0.5 → `Your adultery has been discovered.`, grievance 0→40; ceremony still prints `No one — yet`, `Aelia the Bound slips out before the lamps are lit. No one saw.`, `LUCK CHECK 42 / 100`. Probe cycle 3: roll `0.1445847…` → `Your discipline backfired — Livia Corvus is now content.`, grievance 0→18; ceremony prints `Livia Corvus kneels. The lesson is entered in the ledger of the house.` | The full-screen feedback after an irreversible rite contradicts the engine and the small panel notice (`PolityView.tsx:4164,4172`). A player can believe a caught affair (which records `adultery` and can set `murderedBySpouse`) was unseen, or that a backfire `brought the house to heel`. The `LUCK CHECK` number has no pass/fail meaning without the outcome. | Add `outcome: 'caught' \| 'hidden' \| 'backfired' \| 'held'` (or the engine message + a boolean) to `DomusCeremonyScene`; branch the secondary value, phase III and ledger (`CAUGHT — branded Adulterer`, `CHECK FAILED — grievance +18`); pass it from `App.tsx` / `HouseholdHubPanel.tsx`; keep the panel notice identical. |
| F-02 | P2 | `tests/e2e/domus-ceremonies.mjs:393–404` asserts the fixed adultery strings; `:507` `assert.ok((saved.spouseState?.grievance ?? 0) >= 0, …)` is always true; the seed (`:256–268`) pins grievance 0, and the fresh-campaign seed's adultery roll is `0.9881794…` → not caught, so the only branch executed is the lucky one. `src/game/domusCeremony.test.ts` has 5 tests and none touches `roll` → `LUCK CHECK` (`domusCeremony.ts:63–65`) or an outcome. | Two outcomes that matter can regress silently; the final "persists spouse state" assertion cannot fail; the docs' "verifies … office, addiction, and work-rate" is right but the test header's "spouse state" is not. | Seed a caught adultery (this seed: cycle 2) and assert discovered copy, grievance 40, absence of `No one saw`; seed a backfire (cycle 3) and assert `backfired` copy + grievance 18; replace the tautology with exact `grievance`/`disciplineBackfires`; add unit tests for both `roll`→outcome branches. |
| F-03 | P2 | `src/game/domusCeremonyWiring.test.ts:10–27`: counts `/announceDomusCeremony\(/g` === 2 in the Hub, `kind: 'discipline'` ≥ 2 in App, regex for `mode === 'work_harder' || mode === 'eat_less'`, AT/DONE_AT literals and testids; it never imports a handler or the announcer. | Behaviour is unpinned: moving the announce outside `if (res.ok)`, announcing the wrong target, or dead code with the same tokens keeps all 7 Domus tests green. This is the same "bag of tokens" pattern the Wave-4 redteam flagged (`wave-4/01-review.md:106`). | Extract pure builders (`ceremonyForOffice(office, before, after)`, `ceremonyForDiscipline(mode, before, after)`) and test behaviour with a subscriber, or drive the App handlers in a node test with a fake `announce`; keep only testid stability assertions as source greps. |
| F-04 | P2 | 14 component files call `new THREE.WebGLRenderer`; only `BeastBreeding3D.tsx:275` and `EugenicsExperiment3D.tsx:906` call `forceContextLoss()`. No call in `BeastZoo3D`, `SlaveRanch3D`, `TortureDungeon3D`, `Zersetzung3D`, `Interrogation3D`, `RaceTrack3D`, `Vetting3D`, `CitadelScene3D`, `CombatArena3D`, `DomusCeremony3D`, `ImperiumWorld3DView`, `scene3d/characterSnapshotRenderer`. `DomusCeremony3D.tsx:38–44` keeps a module-level `sharedRenderer` forever. `docs/civic-life-and-quarter.md:289` and `tests/e2e/domus-ceremonies.mjs:407–415` relaunch Chrome after three chambers because "the headless GPU process tolerates only three stacked WebGL theatre mounts". | Contexts are not released on unmount; in a long real session repeated overlay opens (zoo, torture, Zersetzung, ceremony…) pile up until Chrome evicts the oldest live context — plausibly the world canvas. The new shared renderer was meant to cap this, yet the E2E workaround is still in the committed test and no context count is measured. Exact desktop impact is unverified. | Add `forceContextLoss()` after `renderer.dispose()` (or one `disposeRenderer(renderer)` helper) in every overlay owner; release the shared renderer at app teardown; add a structural test that every `new THREE.WebGLRenderer` module either shares a renderer or calls `forceContextLoss`; re-run `domus-ceremonies.mjs` without `relaunchBrowser()` and record it. |
| F-05 | P2 | `src/game/domusPets.ts:44–56`: `regulars: clamp((tavern.regulars ?? 0) + 1, 0, 200)` while the message says only `Loyalty +4`; `src/game/tavernEngine.ts:56,78` computes drink sales from `regulars`; `domusPets.test.ts` never asserts `regulars`. | Pouring a pet a bowl increases the paying customer count (35→36), so every pour silently raises next-cycle tavern revenue/sales; the docs claim the pet effects are loyalty/attack only. Repro: load a fresh autosave, `servePetAlcohol(campaign,'beast_molossian_hound')`, inspect `tavernState.regulars`. | Delete the `regulars` change (a pet is not a paying regular); add assertions `regulars` unchanged, `stock −1`, `loyalty +4`. |
| F-06 | P2 | `HouseholdHubPanel.tsx:61` `hasSlaves = some(health > 0)` but `:129–136` `householdMember('slave')` reads `campaign.slaves[0]`; `familyLifeEngine.ts:643` and `viceEngine.ts:376` resolve `find(targetId) ?? slaves[0]`; `familyLifeEngine.ts:595–596` refuses a spouse without `spouseAgentId` while the Hub shows `Strike Spouse` whenever `spouseName` exists (`:59`). | With `slaves = [{health:0}, {health:50}]`, the Hub renders `Beat Slave` (and dose buttons); the engine strikes/doses `slaves[0]` — the corpse — and the ceremony names the corpse with `the lash`. In the E2E's own seed `spouseAgentId: null` + `spouseName` makes `Strike Spouse` an always-failing button. | Select the first living slave (or pass the explicit id from the row), use one shared `hasSpouse` predicate in UI and engine, and add a dead-first unit case. |
| F-07 | P2 | `tests/e2e/war-table-return.mjs:88–104` stops at `CombatArena3D` mount / unit text; the documented return (`src/App.tsx:1758–1765`, `:1820 setTheater(returnTheater)`) has no test: grep `returnTheater` hits only App, and only `worldFirstOnboarding.test.ts:53–59` checks the brawl/games token. Unit coverage does exist for the gates and the save coercion (`overhaulAcceptance.test.ts:409–416`; `saveSystem.test.ts:128–137,835–860`). | A regression in `conclude → wartable` (or an early clamp at `App.tsx:633–639` when the stage drops after a loss) passes all 2,173 tests and the E2E. The docs call the return contract fixed. | Extend the focused E2E to conclude the started siege and assert the War Table view (`nav-tab-wartable` + launch buttons) is back; export a pure `returnTheaterFor(missionType)` and unit-test all four mappings. |
| F-08 | P2 | `DomusCeremony3D.tsx:91–97` Escape only when `done`; `:408–416` `role="dialog" aria-modal="true"`; `:437–445` close button `disabled={!done}` for 6.6 s; no focus call, no trap/inert, and the beat line `:488` has no `aria-live`. | Keyboard/screen-reader users get no focus move, can Tab into the page behind the modal and fire a background action while it looks modal, and cannot skip a 6.6 s purely-presentational scene. | Focus the dialog heading on mount, trap or `inert` the background, offer Skip/Escape after a short threshold, add `aria-live="polite"` to `domus-phase-line`; add a keyboard check to the E2E. |
| F-09 | P2 | `docs/civic-art-direction.md:339`: "`DomusCeremony3D` (canvas 2D)" — it is `THREE.WebGLRenderer` + rAF + shadows (`DomusCeremony3D.tsx:38–44, 323–399`); "two procedural buttons per pet (Serve Alcohol, dose Soma/Nectar/Dust)" — the card renders 1 serve + up to 3 dose buttons (`HouseholdHubPanel.tsx:445–470`); `docs/civic-life-and-quarter.md:283` "twelve household verbs" — 11 announce paths counted (office, spouse discipline, adultery, `work_harder`, `eat_less`, brawl ×3, dose ×3). `README.md` has no Waves 9–12 result rows and `LEARNINGS.md` stops at Wave 8. | Docs are gameplay: the art guide and ledger describe a build that does not match the tree, and the 17-E2E / 2,173-test history has no ledger rows. | Correct the three sentences; append Wave 9–12 rows to README/LEARNINGS; keep the count 11 or say "eleven". |
| F-10 | P3 | `DomusCeremony3D.tsx:71–89` phase-clock deps `[kind, actorName, targetName, title]` omit `detail`; `:401` scene effect deps `[kind]` while the component reads `actorName/targetName/targetRole/title/subtitle/detail`; `App.tsx:499` replaces the scene state without a `key`/nonce. | A second announcement while the overlay is mounted (possible through the focus gap in F-08, or programmatically) does not rebuild the room and does not restart the timers if kind+actor+target+title match: copy changes while the ritual clock/scene stays mid-beat. | Give the overlay a scene nonce as `key`, or include every read prop in both effect lists, and ignore announcements while one is open. |
| F-11 | P3 | `src/App.tsx:2984` now calls `setCampaign(disciplineSlave(campaign, slaveId, mode))` instead of the previous functional updater; `slaveEconomyEngine.ts:132–160` can no-op (workRate 100 / already reduced) yet `:2988` announces on pre-state only. The UI disables those buttons (`PolityView.tsx:4773,4780`), so this is latent. | A rapid double dispatch can drop the first update; any programmatic call on a no-op slave still stages a rod scene, breaking the "no-op is not narrated" truth. | Keep `setCampaign(prev => …)`; gate the announcement on the post-state actually changing (compare workRate/rations), not on pre-state. |

### Missing tests (ranked)

1. A unit test for `domusCeremonyCopy({…, roll})` → `LUCK CHECK n / 100`, and for each outcome branch — none exists (`domusCeremony.test.ts`).
2. Any browser or handler-level test for the pet card (serve/dose); only a source-string grep (`domusPets.test.ts:96–112`) and no E2E.
3. E2E for the brawl strike buttons, dose-spouse and dose-heir ceremonies; `domus-ceremonies.mjs` covers only slave dose, spouse adultery, spouse discipline and slave Work Harder.
4. A test for `returnTheater` (F-07) and for the `domus-ceremonies` path without a browser relaunch (F-04).
5. A test that a no-op `disciplineSlave` does not announce (F-11), and a mixed-household target test (`slaves[0]` dead) for brawl/dose (F-06).

### Break attempts that held (not findings)

- `rollToFace(scene.roll, 100)` against the engines' 0..1 rolls maps correctly (0.4144→42, 0.988→99); no arithmetic bug — it is the ledger's lack of an outcome that misleads.
- `domusCeremonyCopy` with empty `actorName`/missing fields falls back safely (unit-tested); `announceDomusCeremony` before any subscriber is a no-op.
- `attemptAdultery` with no living slave returns `ok:false` and App opens no ceremony (`App.tsx:2829–2833`).
- `Strike Spouse` with a `spouseName` but no `spouseAgentId` returns `ok:false` and shows `No spouse to strike.`; no crash, no ceremony.
- `consumeSubstance` refuses an unknown target, zero stock and a missing spouse before spending a dose; only the dead-slave fallback (F-06) leaks through.
- `disciplineSlave` no-op is not reachable by mouse today because `PolityView.tsx:4773,4780` disables the two buttons at the limits; only programmatic dispatch reaches F-11.
- The Adultery seed really is the unseen branch (roll ≈ 0.988) — the E2E's expectation is internally consistent; it is just the only branch.

### Area readout

| Area | What I checked | Verdict |
| :--- | :--- | :--- |
| War Table return (Wave 10) | E2E code proves nav + both launch labels + a siege mounts the arena; gates + save coercion unit-tested; return-on-conclude untested | partial — F-07 |
| Civic Instruments (Wave 9) | panel read in full; role gating from `civicInstrumentForRole`; App callbacks return engine messages; research opens the existing `TechTreeModal`; counts/prices computed from engines | sound on inspection (E2E not run) |
| Eugenics theatre (Wave 11) | only the one-line diff (`forceContextLoss`) inspected; E2E 494 lines read at the header only | not independently re-reviewed |
| Domus pets (Wave 12) | pure module + 5 unit tests; UI card present; no E2E; `regulars` side effect | needs fix — F-05/F-06 |
| Domus ceremonies (Wave 12) | four sets + captures seen; five handlers exercised in the E2E; outcome copy wrong; a11y gaps | needs fix — F-01/F-02/F-08 |
| Test truth | 2,173 green; wiring regex only; lucky-seed E2E; tautology; no roll test | weak — F-02/F-03 |

## Wave-2 task

### W2-DOMUS-01 — Make the ceremony tell the truth, and make the test able to fail

- **Goal:** every Domus ceremony's on-screen copy and ledger reflect the real engine outcome (caught vs hidden affair; backfired vs held discipline), and the focused E2E proves both branches instead of the lucky one.
- **Files:** `src/game/domusCeremony.ts`, `src/components/DomusCeremony3D.tsx`, `src/App.tsx`, `src/components/HouseholdHubPanel.tsx`, `src/game/domusCeremony.test.ts`, `src/game/domusCeremonyWiring.test.ts`, `tests/e2e/domus-ceremonies.mjs`, `docs/civic-life-and-quarter.md`, `docs/civic-art-direction.md`.
- **Acceptance:**
  1. `DomusCeremonyScene` carries the outcome from the engine result (`res.message` / state); the caught-adultery copy says the affair was discovered and never says `No one saw`; a backfired discipline says so; the ledger states `CAUGHT`/`UNSEEN` or `BACKFIRED`/`HELD` next to the 1..100 face; the in-panel notice shows the matched engine message.
  2. Unit: `roll = 0.4144398…` → `42 / 100` and the caught copy; `roll = 0.1445847…` → `15 / 100` and the backfire copy; hidden/held branches covered. Wiring tests exercise a builder with a subscriber, not only literal tokens.
  3. `tests/e2e/domus-ceremonies.mjs`: seed a cycle where adultery is caught (cycle 2 for this seed) and assert `grievance 40` + caught copy + `No one saw` absent; seed a discipline backfire (grievance 0, cycle 3) and assert `grievance 18` / `disciplineBackfires 1` + `backfired` copy; replace `assert.ok(grievance >= 0)`; keep the existing office, dose, work-rate and relaunch assertions.
  4. `npm run lint`; `./node_modules/.bin/tsx --test src/game/domusCeremony.test.ts src/game/domusCeremonyWiring.test.ts`; `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/domus-ceremonies.mjs`; `npm test`.
- **Out of scope:** no new ceremony kinds; no re-introduction of `DiceRollOverlay`; no change to luck odds, rolls or engine outcomes; no WebGL-context cleanup (runner-up below); no art changes to the four 3D sets.
- **Runner-up / next:** **W2-WEBGL-01** — release every overlay renderer (`forceContextLoss()` in the remaining owners, one `disposeRenderer` helper, structural test) and re-run `domus-ceremonies.mjs` without `relaunchBrowser()`; then **W2-WAR-01** — extend `war-table-return.mjs` to conclude the siege and assert the War Table returns.

## Confidence

- **High:** F-01 (source branch + direct engine probe), F-02/F-03 (files read in full; exact assertions), F-05 (code path + missing assertion), F-09 (docs vs source), F-11 (diff inspection).
- **Medium:** F-04 (the relaunch workaround and context-loss gap are documented by the E2E authors and the 14-vs-2 count is measured, but Chrome's exact eviction behaviour and desktop impact were not reproduced), F-06 (unit-level reasoning; no browser click), F-07 (absence via grep + source slices), F-08 (source inspection), F-10 (source inspection).
- **Unverified:** no Chrome/E2E was run, so none of the 17 E2Es is independently confirmed here; `npm run build` was not run; no runtime WebGL-context count or memory measurement; the eugenics-cinematic E2E was only read at its header/retry helper (`eugenics-cinematic.mjs:1–80`); the eugenics/civic-instruments/war-table/aether/office-cast screenshots were not viewed; the Mädchen art gap was not reviewed; the "17 focused E2Es" claim was not reproduced.
- Probes were throwaway scripts under `/tmp/w13probe` only.

*Only file written is this report. No app/tests/git changes; no softening overlay proposed.*
