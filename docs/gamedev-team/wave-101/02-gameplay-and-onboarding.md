# Wave 101 — Gameplay + Onboarding Review

Seat 02 · Gameplay + Onboarding. Read-only review at HEAD `67a6d28cddd40d360c726e5f4d0a8b1340ef41fc` (`67a6d28`, 2026-12-24 08:04:55 +0100), snapshot 2026-12-24
16:44–17:05 +01:00, Node v26.14.0, tsx 4.23.15. The tree was already dirty before any read (102 `git status --short` entries at 16:58, including uncommitted
`src/App.tsx`, `src/components/CombatArena3D.tsx`, `src/game/spectacleInterventions.ts`-adjacent work). The only write is this report.

## Verdict

**CONDITIONAL PASS for the default path — title → 3D city → Examinator-III's four inquiries → Regula Octava duel → Civis Atlantis → three citizen duties → Skill Tree →
"Claim Your First Office: Vetting Agent" — but FAIL on one of the two nonlethal thumbs the first screen invites you to give.**

- The branch the fresh guide opens on — "Enter the Trial of the Thumb" → *Spare the fallen* — leaves a brand-new player at **18% Dominance**. After the full guided chain
  the Next-step banner still says "Claim Your First Office: Vetting Agent", the guide detail still says "requires 20% Dominance and 80 DA", yet the office gate refuses:
  `eligible:false`, `unmetReasons:["Requires 20% Dominance (current: 18%)."]`, and `applyForDoctrinalOffice` returns `approved:false` with the same sentence. The docs
  promise the seal "landing cleanly at 20% Dominance" (`docs/gameplay-complete-guide.md:79`). Measured in the engine: spare `18 → 16 → 18`; humiliate `18 → 20 → 22`
  (approved, "Invested as Vetting Agent (5/5 BFT Consensus)!"); skipped `18 → 18 → 20` (approved). **Top finding ONB-101-01, P1.**
- No citizen-stage action the player can see raises Dominance: the three citizen duty pairs carry no Dominance effect, the Under-Forum brawl victory grants none, and the
  Council/Arena are stage-gated. The only recovery I found is clicking the HUD "Advance Cycle →" twice and never being told why: at `cycle >= 3` `deriveProgressionStage` flips to
  `magistrate` (`progressionGuide.ts:197`), reopening Arena/War Table, where a gladiator-games win grants +5 Dominance (`strategyEngine.ts:4318`). On that screen the
  guide then tells a player who never held an office "Your office changed your civic role" (`progressionGuide.ts:594-597`).
- Everything spoken around that gate is strong: world-first start, one clear first CTA, an inquiry bubble that escalates cleanly to the duel CTA after 4 passes, a
  role-reveal that names the three posts, and a stage-filtered milestone list. Two of three trial outcomes reach the first office exactly as documented; only "spare" is
  trapped.
- Three P2s sit beside it: a defeat card that explains nothing (ONB-101-02); a fresh guide that keeps naming the Trial of the Thumb while the in-world bubble offers the
  duel, after which the trial is silently gone and its ledger is null (ONB-101-03); and the false "Your office changed your civic role" copy at cycle ≥ 3 (ONB-101-04).

## Evidence inspected

- **Snapshot / status:** `git rev-parse HEAD` → `67a6d28cddd40d360c726e5f4d0a8b1340ef41fc`. `git status --short | wc -l` → 102 at 16:58. `docs/gamedev-team/wave-101/`
  held seat reports from 01, 03–16 (not mine) before I wrote; read the `lex-gamedev-team` skill (report contract, 16-seat roster with seat 02 = Gameplay + Onboarding),
  seat 03's and 15's report openings to avoid claiming their ground (03 covers humiliate's missing inner-cost copy; 15 covers the trial's belief void — neither covers the
  Dominance gate).
- **Executed evidence — focused suites:** `./node_modules/.bin/tsx --test src/game/worldFirstOnboarding.test.ts src/game/spectacleInterventions.test.ts` → exit 0, `pass
  2`, `fail 0`, `worldFirstOnboarding.test.ts — 4 cases (63 ms)`, `spectacleInterventions.test.ts — 41 cases (256 ms)`, runner `duration_ms 1281`.
- **Executed evidence — my engine probes** (temp scripts `/tmp/w101_probe3.ts`–`/tmp/w101_probe5.ts`, outside the repo; all calls are the real exported engines, no mocks):
  - `/tmp/w101_probe4.ts`: for each trial outcome — `createInitialCampaign(PROFILE)` (default-profile shape of `App.tsx:380-387`),
    `startArenaShow(createCombatEncounter(nations[0],'arena_trial',c), c)` advanced by `advanceArenaShow(...,100)` to victory (the `runTrial` pattern of
    `src/game/arenaTrial.test.ts:26-49`), `spectacleVerdict(...,'spare'|'humiliate')` or `recordArenaTrialVerdict(...,'skipped')`, the 4 aligned `answerVettingInquiry`
    calls, `completeVettingDuel`, `performCivicRoleDuty` × 3 (`citizen-water-rota`, `citizen-tenement-repairs`, `citizen-night-market-lamps`, first choice),
    `unlockSkillNode('martial_1')`, `'shadow_1'`, `'imperial_1'`, then `getGuidedNextStep` + `checkOfficeEligibility(...,'vetting_agent')` +
    `applyForDoctrinalOffice(...,'vetting_agent','I will serve the ledger with a clean hand.')`:
    - `[spare] pre dom=18 afterTrial=16 afterSeal=18 afterDuties=18 spLeft=0 guide1="Spend 3 Skill Point(s) & Equip Gear" guide2="Claim Your First Office: Vetting Agent"
      eligible=false unmet=["Requires 20% Dominance (current: 18%)."] applyApproved=false msg="Requires 20% Dominance (current: 18%)."`
    - `[humiliate] … afterTrial=20 afterSeal=22 afterDuties=22 … guide2="Claim Your First Office: Vetting Agent" eligible=true applyApproved=true msg="Invested as Vetting Agent (5/5 BFT Consensus)!"`
    - `[skip] … afterTrial=18 afterSeal=20 afterDuties=20 … guide2="Claim Your First Office: Vetting Agent" eligible=true applyApproved=true msg="Invested as Vetting Agent (5/5 BFT Consensus)!"`
  - `/tmp/w101_probe3.ts` (earlier pass): fresh campaign = dominance 18, dinarii 460, cycle 1, skillPoints 2, office `aspirans`; stage-safe objectives at fresh `vetting,
    civic_duty, first_research, power_plant, brokers_scale`; after the 4 accepted inquiries dinarii 560 and the guide still "Trial of the Thumb"; after
    `completeVettingDuel` stage `citizen`, dominance 20, dinarii 680, SP 3, role Citizen / Civis Atlantis. After two `advanceGlobalCycle` calls Dominance stayed 18 and
    cycle was 2; the third-cycle read gave stage `magistrate` and the title `Serve as Citizen: open your duty docket` with detail "Your office changed your civic role."
    while `currentOfficeId` was still `civis`.
  - `/tmp/w101_probe5.ts`: fresh `canLaunchCombatMission(fresh,'arena_trial')` → `{allowed:true}`; after the 4 inquiries `{allowed:true}` and the guide is still "Trial of
    the Thumb"; after `completeVettingDuel` **without any trial**: guide "Walk the Civic Quarter as Citizen", `canLaunchCombatMission` → `{allowed:false,"reason":"The Trial
    of the Thumb is a vetting rite, already behind you."}`, `arenaTrialLedger(...)` → `null`, `vetting.completed` true, dominance 20.
- **Read — first ten minutes:** `src/components/TitleScreen.tsx:79-80` (`data-start` button "Enter Imperium"); `src/App.tsx:380-387` (DEFAULT_PROFILE), `:1030-1052`
  (`startNewCampaign`: `setCombat(null)`, `setTheater('world3d')`, `setScreen('playing')`), `:2209-2217` (Enter/Space on title), `:1262` (`arenaTrialLauncherRef` →
  `launchCombatMission(nations[0].id,'arena_trial',0,undefined,true)`), `:1916-2010` (`handleConcludeCombat`: `returnTheater` for `vetting_duel` is `world3d`, builds
  `battleSummary.roleReveal` only when `vetting_duel && next.vetting.completed`), `:2022-2039` (`handleSkipArenaTrial`), `:2716-2726` (`hud-advance-cycle-btn`, title
  "Advance one Imperial Cycle (process household, stipends & world events)").
- **Read — guide and gating:** `src/game/progressionGuide.ts:170-213` (`deriveProgressionStage`; `isMagistrate = highestHeldRank >= 2 || dominance >= 26 || cycle >= 3` at
  `:197`), `:216-238` (theater allowlists: citizen = polity/world3d/skills/armory/codex; magistrate adds wartable/council), `:250-259` (`canAccessObjective`), `:260-272`
  (citizen polity sub-tabs overview/citizens/offices/chronicle), `:399-560` (`getGuidedNextStep`: fresh → "Trial of the Thumb"; after duties → "Spend N Skill Point(s) &
  Equip Gear"; then → "Claim Your First Office: Vetting Agent" with detail "Apply for Vetting Agent (Rank 2, requires 20% Dominance and 80 DA) in Polity → Offices. …" at
  `:531`; magistrate branch `:545-597` contains "Your office changed your civic role."), `:777+` (objective list), `:912-919` ("Take an audience" objective).
  `src/components/CampaignObjectivesPanel.tsx:37-52` (stage-safe filter before counts/slices).
- **Read — inquiries, duel, trial:** `src/components/VettingSpeechOverlay.tsx:123-207` (`pending`, `allPassed`, the far "Examinator-III is waiting…" hint + "◎ Face
  Examinator-III", the near question/verdict bubbles, `vetting-duel-bubble` "All four inquiries are recorded. Only the sand remains." + `vetting-duel-cta-world` "Enter
  the Regula Octava Duel", the seal bubble); `src/game/arenaTrial.ts:22-24` (`arenaTrialPending = !vetting.completed && !vetting.arenaTrial.completed`);
  `src/game/actionGating.ts:158-204` (`canLaunchCombatMission`); `src/components/CombatArena3D.tsx:6086-6108` (`arena-trial-controls`, coach "Back the House — 25 DA",
  `arena-trial-skip`), `:7879` (`spectacle-verdict-spare`), `:7888` (the spare face: "Spare the fallen: +4 Ethics, −2 Dominance, and −4 Suspicion unless the Imperator is
  sadistic. …"), `:7952` (`spectacle-verdict-humiliate`).
- **Read — the numbers:** `src/game/spectacleInterventions.ts:986-1024` (guards: no bout → refused; not victory → refused; already verdict → refused; `arena_trial` +
  `slay` → refused "Trial of the Thumb is a nonlethal rite…"), `:1036-1060` (humiliate: ethicalScore −2 `:1039`, dominance +2 `:1040`, tyranny +1 `:1043`,
  arenaDestabilisation `:1046-1054`, `recordArenaTrialVerdict(remembered,'humiliated')` `:1072-1073`), `:1124-1132` (spare: ethicalScore +4 `:1126`, **dominance −2
  `:1128`**, suspicion −4 `:1129`), `:1146-1151` (`recordArenaTrialVerdict(remembered,'spared')`). `src/game/polityEngine.ts:1206-1260` (`finalizeCitizenshipIfReady`;
  `dominance: Math.min(100, campaign.dominance + 2)` at `:1231`, `+120` dinarii `:1230`, `skillPoints + 1` `:1232`, `aspirans → civis` `:1228`), `:300-322`
  (vetting_agent: rank 2, minDominance 20, applicationFee 80, requiresOfficeId civis, maxEthicalDebt 14), `:1334-1381` (`checkOfficeEligibility`; the reason string
  template at `:1367`), `:1429-1520` (`applyForDoctrinalOffice`; <12-char statement refusal, then eligibility, then council vote), `:1320-1331` (`completeVettingDuel` →
  `finalizeCitizenshipIfReady`). `src/game/civicRoleEngine.ts:176-253` (the three citizen duties and all six choice effects — no Dominance term anywhere), `:713-774` (the
  Warden's duty choices that DO carry +2 Dominance — not reachable as a Citizen). `src/game/civicRoleEngine.ts:1236-1273` (`civicRoleDuties`, `performCivicRoleDuty`).
- **Read — alternative Dominance sources:** `src/game/strategyEngine.ts:4266-4292` (brawl victory: XP/DA/ethics −14/brawling, no Dominance), `:4314-4325` (gladiator_games
  victory: `dominance: clamp(campaign.dominance + 5, 0, 100)` at `:4318`), `:4167-4177` (vetting_duel defeat briefing), `:4248-4262` + `:3893+` (`applyCombatOutcomeBase`;
  the +1..+2 Dominance branches at `:4038-4160` are arena/narrative outcome flavour, not reachable at Citizen). `src/game/audienceEngine.ts:321` / `:219-313` (audience
  `dominanceDelta` 8/3/2/5 — the Council theater is not in the citizen allowlist). `src/game/progressionGuide.ts:216-238` for `advanceGlobalCycle` dominance cap (none
  added; probe confirmed 18→18).
- **Read — defeat summary:** `src/components/BattleSummary.tsx:39-56` (props + `Victoria`/`Clades`, "Battle Won"/"Battle Lost"), `:58-85` (`civic-role-reveal`),
  `:120-224` (first-blood aftermath block, XP / Denarii / Level / SP / AP grid, "Continue" `battle-summary-continue` — no defeat reason or hint on the defeat path). `grep
  -n markusBriefing src/App.tsx` → only four hits, all petition/law (2930, 4653, 4684, 4694); none after combat.
- **Read — tests and E2E (read, not run):** `src/game/arenaTrial.test.ts:52-70` (trial is optional/once; skip → guide switches to "Answer Examinator-III (0/4 Inquiries)",
  `canLaunch` false afterwards), `:91-121` (the "spare and humiliate … no purse, XP, conquest, career or remains" case — asserts purse/XP/remains/career fields but
  **never asserts Dominance or ethicalScore**, while the code moves Dominance 18→16 / 18→20), `src/game/worldFirstOnboarding.test.ts:30-146` (4 cases; `citizenCampaign()`
  completes the duel *without* any trial verdict; the duty→guide case at `:105-125`). `tests/e2e/arena-trial.mjs:1-165` (guide CTA opens the trial; 25 DA coach; verdict
  auto-opens; slay disabled; **humiliate** path; "Finish the Rite" → world3d + guide matching "Answer Examinator-III (0/4 Inquiries)"), `tests/e2e/vetting-in-world.mjs`
  (boots `?autostart=1`, bypasses the title screen), `civic-role-open-world.mjs:312-376` and `overhaul-playthrough.e2e.mjs:197-224` (first office only reached via
  injected autosave or textarea claim). `grep -rn "spectacle-verdict-spare" tests/e2e` — no E2E click on the spare thumb.
- **Read — docs:** `docs/gameplay-complete-guide.md:79` ("…granting `+120 DA`, `+1` Skill Point, `+2%` Dominance (landing cleanly at **`20%` Dominance**) and a Concilium
  Culturae inscription"); `docs/civic-life-and-quarter.md:470` (guide/objective routing); `docs/gameplay-complete-guide.md:409` and `docs/arena-breeding-gambling.md:276`
  (the wave-99/100 verdict gate description — no Dominance interaction with the office gate is documented).

## Findings

| ID | Severity | Evidence | Impact / repro | Recommended fix |
| --- | --- | --- | --- | --- |
| ONB-101-01 | P1 | `src/game/spectacleInterventions.ts:1128` (spare −2 Dominance, applied for `arena_trial` too); `src/game/polityEngine.ts:1231` (seal only +2); `src/game/polityEngine.ts:1367` / probe4 `[spare]` line above; docs `docs/gameplay-complete-guide.md:79`; no citizen duty has a Dominance term (`civicRoleEngine.ts:176-253`). | A fresh player who takes the guide's first CTA and gives the *sparing* thumb reaches 16, seals at 18, and after three duties + spending 3 SP (probe4 shows `spLeft=0`) reads "Claim Your First Office: Vetting Agent" (`Open Offices`). The office card refuses with "Requires 20% Dominance (current: 18%)." and `applyForDoctrinalOffice` returns `approved:false` with the same text. The two sibling outcomes succeed: humiliate 22 → approved, skip 20 → approved. No visible citizen-stage action restores 2 Dominance; the only way out I found is two unrelated-looking "Advance Cycle →" clicks (stage flips at `cycle>=3`, `progressionGuide.ts:197`), then a sanctioned gladiator-games win (+5, `strategyEngine.ts:4318`). A new player cannot infer that; the honest choice the trial celebrates is the one that blocks the promised first office. | In `finalizeCitizenshipIfReady` (`polityEngine.ts:1231`) let the seal land on the documented floor: `dominance: Math.max(20, Math.min(100, campaign.dominance + 2))`. Spare still costs its −2 in the trial ledger/receipt and the player still starts 2 lower than a humiliator; every new Civis reaches the 20% gate. Update the guide test and add the spare-path case (W2-ONBOARD-101-01). Alternative: make the `arena_trial` verdict's dominance component ledger-only in both verdict branches (`:1040` and `:1128`) — more files and a face-copy change. |
| ONB-101-02 | P2 | `src/components/BattleSummary.tsx:51-56` (only "Clades / Battle Lost"), `:217-224` (single Continue, no hint); `src/game/strategyEngine.ts:4167-4177` (defeat still writes `markusBriefing` "Examinator-III knocked you to the sand. Under Regula Septima you may rise, refine your positioning, and re-enter Gladiatorum Sodalitas."); `grep markusBriefing src/App.tsx` → petition/law only. | Lose the Regula Octava duel and the only summary is "Clades / Battle Lost", `+0 XP`, `+0 DA`, Level 1→1, `+0 SP`, AP 2, Continue. The encouraging retry briefing the engine already produces is never rendered. The world duel bubble does let you retry (so not a dead end), but the card gives a first-timer no reason, no "you may re-enter" permission and no next action beyond an unexplained Continue. | Pass a defeat hint into `BattleSummary` (the existing `markusBriefing`, or a fixed line: "You wake again at the Gate. Stance and gear can be changed before re-entering the duel.") and render it only when `victory === false`. Wave-100 keyboard focus contract (`role="dialog"`) must be preserved. |
| ONB-101-03 | P2 | `src/game/arenaTrial.ts:24` (`arenaTrialPending = !vetting.completed && …`); probe5 output above; `src/components/VettingSpeechOverlay.tsx:123-207` (overlay offers "Enter the Regula Octava Duel" as soon as 4 inquiries pass, regardless of trial); `src/game/progressionGuide.ts:399-430` (still returns "Trial of the Thumb" after 4 passes); `tests/e2e/arena-trial.mjs` (never exercises this order). | Complete the 4 inquiries first (the overlay's own path) and the guide and the bubble disagree: the guide still says "Trial of the Thumb", the bubble says "Enter the Regula Octava Duel". Win the duel and the trial is permanently lost: `canLaunchCombatMission` → `{allowed:false, reason:"The Trial of the Thumb is a vetting rite, already behind you."}` although the ledger is `null` and the guide never mentioned the trial again. The first verdict, its ledger and its receipt are skipped without a word — the "nonlethal trial is offered once" promise is broken by ordering. | Pick one: (a) let the duel CTA outrank the trial only after the trial is settled or skipped, and have the guide, after 4 passes with an open trial, say "Face the Trial of the Thumb or go straight to the duel"; or (b) have `finalizeCitizenshipIfReady` record `recordArenaTrialVerdict(…,'skipped')` when the duel is won without a trial, so state, reason and guide agree. Whichever, add the inquiries-first order to `vetting-in-world` or a probe case. |
| ONB-101-04 | P2 | `src/game/progressionGuide.ts:545-597` (the magistrate branch that renders "Your office changed your civic role."); probe3: cycle 3, `currentOfficeId` still `civis`, guide title "Serve as Citizen: open your duty docket". | The exact screen the spare player reaches after the two unexplained Advance Cycle clicks tells them "Your office changed your civic role" — no office was ever held or changed. The lie papered over ONB-101-01's recovery path and would also hit a player who loses/never claims an office. | Gate the "Your office changed…" detail on `highestHeldRank >= 1` (or on the office having changed since the last guide render); otherwise say "No office yet — serve your Citizen duties, or take the reopened Amphitheatrum" (and in the same edit name the gladiator-games Dominance reward). |

### What is already strong

- **World-first entry holds.** `startNewCampaign` sets campaign, clears combat and sets `theater='world3d'` (`App.tsx:1030-1052`); the title's primary control is a plain
  `Enter Imperium` (`TitleScreen.tsx:79-80`); the guide's first CTA is the in-world trial (`progressionGuide.ts` fresh branch; the E2E of record walks CTA → trial →
  world3d).
- **One clear first action, and the inquiry gate reads cleanly.** Fresh guide = "Trial of the Thumb" with the 25 DA coach, a Skip that costs nothing; the overlay shows
  "Examinator-III is waiting…", a count of pending inquiries and the "◎ Face Examinator-III" affordance (`VettingSpeechOverlay.tsx:123-207`); after 4 passes the bubble
  becomes the duel CTA with "All four inquiries are recorded. Only the sand remains."
- **The post-seal chain is coherent for the two working verdicts.** Probe4: three duties seal, guide says "Spend 3 Skill Point(s) & Equip Gear", spend three
  `unlockSkillNode` buys, guide becomes "Claim Your First Office: Vetting Agent", and `applyForDoctrinalOffice` returns approved for humiliate and skip. A duty seal
  advances the guide to the next ready post in 3D (`worldFirstOnboarding.test.ts:105-125`).
- **The new citizen is shown what they are.** `BattleSummary` renders `civic-role-reveal` ("Citizen · Civis Atlantis · help" + The Water Rota / The Leaking Landing /
  Lamps Over the Night Market + "Walk the Civic Quarter · take a role duty at any Civic Post I–III") (`BattleSummary.tsx:58-85`; asserted by
  `worldFirstOnboarding.test.ts:61-99`).
- **Objective list respects the stage.** `CampaignObjectivesPanel.tsx:37-52` filters through `canAccessObjective` before counting and slicing: at fresh the stage-safe set
  is `vetting, civic_duty, first_research, power_plant, brokers_scale`; at citizen six entries, `vetting` done, and the "Take an audience" objective
  (`progressionGuide.ts:912`) never leaks into the citizen Milestones even though `'council'` is not an allowed theater for a Citizen.
- **Skip is honest.** `handleSkipArenaTrial` records `skipped`, clears combat and toasts "You leave the sand. The trial is behind you; your inquiry docket is untouched.";
  `canLaunchCombatMission` refuses a second trial and the guide moves on to the inquiries (`arenaTrial.test.ts:52-70`).

## Wave-2 task

### W2-ONBOARD-101-01 — Make the Trial of the Thumb unable to strand a new Civis below the Vetting Agent Dominance gate

- **Goal.** After the optional nonlethal trial, sealing Civis Atlantis must leave Dominance at or above the Vetting Agent requirement (20%), so that at the moment the
  guide says "Claim Your First Office: Vetting Agent" the office is actually applicable. Outcome-level: for all three trial outcomes — `spared`, `humiliated`, `skipped` —
  a fresh default-profile campaign that then passes the four inquiries, wins the Regula Octava duel, seals the three citizen duties and spends the three Skill Points
  reaches `checkOfficeEligibility(…,'vetting_agent').eligible === true` and `applyForDoctrinalOffice(…).approved === true`. Measured today: spare `18 → 16 → 18`, refused;
  humiliate `22`, approved; skipped `20`, approved.
- **Files (recommended implementation: the floor at sealing, three source files):**
  - `src/game/polityEngine.ts` — in `finalizeCitizenshipIfReady` (`:1231`) replace `dominance: Math.min(100, campaign.dominance + 2)` with `dominance: Math.max(20,
    Math.min(100, campaign.dominance + 2))`; leave every other seal reward (`+120 DA`, `+1 SP`, office swap, chronicle) untouched. No save-schema change (Dominance is
    already persisted).
  - `src/game/worldFirstOnboarding.test.ts` — add one CASES row (and bump the `worldFirstOnboarding.test.ts — 4 cases` title and its `4 cases` count at `:129` to 5): the
    probe4 sequence for `spared` (using the `runTrial` pattern, the four aligned `answerVettingInquiry` calls, `completeVettingDuel`, the three `performCivicRoleDuty` first
    choices, `unlockSkillNode('martial_1'|'shadow_1'|'imperial_1')`), asserting `dominance === 20`, `getGuidedNextStep(state).title === 'Claim Your First Office: Vetting
    Agent'`, `checkOfficeEligibility(state,'vetting_agent').eligible === true`, `applyForDoctrinalOffice(state,'vetting_agent','I will serve the ledger with a clean
    hand.').approved === true`; and the same tail for `humiliate` (dominance stays 22) and `skipped` (20).
  - `src/game/arenaTrial.test.ts:91-121` — extend the "spare and humiliate … no purse, XP, conquest, career or remains" case to state what it actually pins: spare still
    records `dominance 18→16`, humiliate `18→20`; after `completeVettingDuel` the spared campaign lands at 20, i.e. the trial receipt survives and the first-office gate no
    longer depends on which thumb was given. (If the alternative is chosen instead, this is where the "no Dominance from a trial verdict" assertion goes, with the face copy
    fixed at `CombatArena3D.tsx:7888` for the trial.)
  - `docs/gameplay-complete-guide.md:79` — append one clause to the Reward sentence: the seal floors a new Civis at 20% Dominance, so a `−2` trial spare cannot block the
    first office (the "landing cleanly at 20%" claim then stays true for every verdict).
  - `scripts/test-parity-manifest.json` — one refresh by the lead after the new CASES row and assertions land (counts change; do not hand-edit numbers in the report).
- **Focused E2E (one):** extend `tests/e2e/arena-trial.mjs` (or add `tests/e2e/arena-trial-spare.mjs` cloned from it): fresh `?autostart=1`; click the guided CTA; assert
  `spectacle-verdict-spare` offers "Spare the fallen: +4 Ethics, −2 Dominance…" and is clickable; click it; assert the receipt shows the spare verdict and that the
  persisted autosave has `vetting.arenaTrial.verdict === 'spared'`; "Finish the Rite" returns to `world3d-vetting` etc. — the existing humiliate path stays. The E2E
  proves the spare thumb is reachable and recorded; the 20% floor is proven by the engine case above (the E2E cannot win the AP duel).
- **Acceptance:**
  1. `./node_modules/.bin/tsx --test src/game/worldFirstOnboarding.test.ts src/game/arenaTrial.test.ts src/game/spectacleInterventions.test.ts` → exit 0;
  `worldFirstOnboarding.test.ts — 5 cases`; the new spare case fails on the current tree (pre-fix: `dominance 18`, `eligible false`, unmet reason "Requires 20% Dominance
  (current: 18%).") and passes with the one-line floor.
  2. Same probe4 output after the fix: `[spare] afterSeal=20 … eligible=true applyApproved=true`; `[humiliate]` still 22 and approved; `[skip]` still 20 and approved. No
  other seal reward or message changes; `docs/gameplay-complete-guide.md:79` is true verbatim for all three verdicts.
  3. `npm run lint` exit 0; `node scripts/test-parity.mjs` → `PARITY OK`, `problems=0` after the lead's single manifest refresh; `git diff --stat` lists only the files above.
  4. Focused E2E exits 0 both in the spare variant and on the existing humiliate path; `slay` stays disabled in the trial (`spectacle-verdict-humiliate`/`spectacle-verdict-spare` only).
- **Out of scope:** changing `minDominance: 20` or the 80 DA fee (`polityEngine.ts:300-322`), the guide's "requires 20% Dominance and 80 DA" wording, the slay refusal,
  the trial's ethics/suspicion/satiety/tyranny effects, the spectacle copy rewrite for humiliate (seat 03's PSY-101-03), the trial's propaganda/belief gap (seat 15's
  ground), any office rebalancing, any save-schema change, the unrelated red asset tests in other seats' reports.
- **Runner-up (if this slot is taken): W2-ONBOARD-101-02 — make the Regula Octava defeat card explain itself.** Thread the existing defeat `markusBriefing` (or a fixed
  "You rise again at the Gate — re-enter the duel when ready" hint) into `BattleSummary` and render it when `victory === false`; assert it with
  `renderToStaticMarkup(BattleSummary …)` in `worldFirstOnboarding.test.ts`, keep the Wave-100 dialog role/focus contract and the "Continue" test id. Files:
  `src/components/BattleSummary.tsx:39-56`/`:217-224`, `src/App.tsx:1916-2010` (pass the hint), the test. Acceptance: a lost vetting duel renders the hint above Continue;
  the victory/won card and all Wave-100 E2E ids are unchanged; lint exit 0.

## Confidence

- **High on ONB-101-01.** It is an executed end-to-end engine probe, not a reading: the exact exported chain the app calls (create → trial → verdict → inquiries → seal →
  duties → SP → guide → eligibility → apply) produced the numbers quoted above for all three verdicts in one run; the docs sentence is verbatim; the static reads
  (`spectacleInterventions.ts:1128`, `polityEngine.ts:1231`, `:1367`) explain each step.
- **High on the recipe and the numbers' arithmetic;** **medium on the player-facing severity**: I did not sit in a browser to watch the refusal render.
  `checkOfficeEligibility`'s string is the same template the offices UI consumes and `applyForDoctrinalOffice`'s return repeats it, so the refusal is what the engine
  would show.
- **Medium on ONB-101-02/03/04.** They rest on static reads plus engine probes (`probe5` for the trial loss; `probe3` for the cycle-3 title). The UI wiring is read from
  JSX; no rendered defeat card or cycle-3 banner was captured from a browser by this seat.
- **Medium on "no other path restores Dominance":** I read the citizen duty data (all six choice effects), the brawl and gladiator reward branches, the theatre/sub-tab
  allowlists and the audience engine's dominance deltas. I did not enumerate every narrative/random event that could theoretically touch `dominance`; the probe-based
  statement (tasks/arena are gated; citizen duties and brawl grant none) is the one I stand behind.

### Unverified

- No browser, no WebGL, no E2E suite run by this seat: `tests/e2e/arena-trial.mjs` and `tests/e2e/vetting-in-world.mjs` were read, not executed; the title click ("Enter
  Imperium"), the trial coach/verdict buttons, the overlay bubbles and the offices UI refusal were not clicked. Those claims are source-read.
- I did not run the full `npm test`; only the two focused suites above (green) plus my /tmp probes. Other seats report the full fleet red (259/262, three asset-drift
  files) — not re-run or verified here.
- I did not run `npm run lint`, the client build or `test:parity` on their own; after writing I ran `node scripts/gamedev-wave.mjs --wave 101` once: this report is
  accepted (`ok 02-gameplay-and-onboarding.md (204 lines)`) and parity printed PASS, while the wave run itself exits FAIL only because one other seat's report was
  still missing at that moment. The new-case counts / manifest refresh are part of the Wave-2 task acceptance, not measured.
- I did not test the trial followed by other pre-vetting actions (patron favour, satiety, chants) in the UI; the probe only read `campaign.dominance` (and the verdict
  ledgers) — the receipt text and crowd effects were not re-measured here (seats 03/15 own those).
- I did not audit legacy saves migrated into the citizen stage (a pre-Wave-99 save with `vetting.completed` and no trial ledger would read as trial-pending-false; whether
  that should show "already behind you" is outside this pass).
- The claim "two Advance Cycle clicks are the only visible way out" is probed at the engine level (`advanceGlobalCycle` left dominance at 18; stage flips at cycle 3); the
  HUD button's click and the absence of any other visible Dominance source in the Polity/Offices screens were read, not driven.

Only file written is this report. No app/tests/git changes.
