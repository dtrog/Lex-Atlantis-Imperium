# Wave 87 — Gameplay + Onboarding Review

**Seat 02 · Wave 87 · read-only review.** Question: does the first ten minutes work — and is the core loop readable and addictive? Trace: Title → Vetting (Examinator-III → VettingSpeechOverlay → Regula Octava duel → Doctrinal Office) → world3d → civic role → first arena card → Domus / Mädchen / heir. Economy balance (seat 16), clinical psychology (18), bug-hunting (01) and player-kind coverage (11) are other seats' ground. Source-and-docs reading only: no tests, build, browser or E2E were run.

## Verdict

**The first act is strong; the loop breaks exactly where it should become addictive. P0: none. P1: four.**

Title → 3D Gate of Initiation → four Examinator-III inquiries → Regula Octava duel → `civic-role-reveal` → Citizen → first civic duty is authored and legible. Every step names its CTA, stage gates hide the War Table and late systems, "Enter Imperium" lands directly in `world3d`, and each seal names the next post. This is not a tutorial that needs replacing.

The loop then stops advancing at the moment the player earns their first office. `getGuidedNextStep` has one unconditional Magistrate branch: "Serve as … open your duty docket". It never checks whether all three duties are sealed, and it never names the first Arena card or the courtship → Domus route. The Arena — the loudest, most watchable loop in the game — exists only inside a collapsed "Milestones n/m" disclosure, whose count uses objectives the current stage cannot even open. The "Enter the Civic Quarter" CTA also does not take you into the Quarter: it scrolls the page below the 80vh city and auto-opens the 2D duty card.

**Verdict: onboarding is well authored up to the first office; after it, the "next step" surface points back at itself.** Fix GP-01 first, then the two missing deep links (Arena GP-03, Domus GP-04) and the world-first arrival (GP-02) before calling the first ten minutes done.

**Hooks that are already there.**

- The Trial of Spirit is a real 3D initiation at the Gate (Examinator-III, four inquiries, a refused answer returns you to the same question) rather than a form.
- The Regula Octava duel ends in a Civic role reveal that names your three duties; you finish as a named Citizen, not a statline.
- The first duty has a concrete choice, a recorded result, and a visible next post. "Next in the Quarter" is exactly the right instinct.
- Stage gating keeps war, council and swarms out of the first minutes; the city is not buried under a dashboard.

**Unhooks (fix to make the loop stick).**

- After the first office the banner loops on "Serve as … open your duty docket" and never suggests the Arena (GP-01/03).
- The first guided civic act scrolls away from the city onto a 2D duty card (GP-02).
- The Domus / courtship / heir segment of the promised loop has no signpost at all (GP-04).

## Evidence inspected

Docs:

- [CLAUDE.md](../../../CLAUDE.md) — civic design frame: 3D is the main play surface; War Table stage-gated to Magistrate+; veterans' replay rules.
- [docs/gamedev-team/README.md](../README.md) — review contract, frozen headings, 18-seat wave rules.
- [docs/gamedev-team/LEARNINGS.md](../LEARNINGS.md) — recent guidance, incl. W2-GP-01 (Citizen CTA opens the next performable post) and the still-open "Milestone list includes clickable Open Civic Instruments".
- [docs/civic-life-and-quarter.md](../../civic-life-and-quarter.md) — core loop (22-61), screen flow (174-228), VettingSpeechOverlay and civic-role test ids.
- [docs/gameplay-complete-guide.md](../../gameplay-complete-guide.md) — stage loop (§II), the arena's real-time rules (341), office practice.
- [docs/aether-eclipse-overture.md](../../aether-eclipse-overture.md) — five-beat, 26-second cold open; launched only from the title's overture button, never on load.
- [docs/arena-breeding-gambling.md](../../arena-breeding-gambling.md#L17) — arena is a real-time auto-resolved show, never the AP turn loop.
- [docs/feature-overview-good-and-evil.md](../../feature-overview-good-and-evil.md) — read for onboarding hooks; has none (moral ledger only).

Source (full-file reads unless noted):

- [src/game/progressionGuide.ts](../../../src/game/progressionGuide.ts#L324-L437) — `getGuidedNextStep` (324-598), stage derivation (151-194), stage tabs and features (241-300), objectives (599-748), `nextObjectives` (750-762).
- [src/components/CampaignObjectivesPanel.tsx](../../../src/components/CampaignObjectivesPanel.tsx#L28-L114) — whole file (129 lines): guided banner, milestone disclosure, filtering.
- [src/components/TitleScreen.tsx](../../../src/components/TitleScreen.tsx#L76-L134) — whole file (159 lines): seven first-run controls.
- [src/components/CivicRolePanel.tsx](../../../src/components/CivicRolePanel.tsx#L79-L96) — focus effect, "Next in the Quarter" (257-317), rank-lock copy.
- [src/components/PolityView.tsx](../../../src/components/PolityView.tsx#L3038-L3074) — courtship `<details>` and its gate; office application form (3606-3627); Domus overview card (1869-1900); arena deck.
- [src/components/BattleSummary.tsx](../../../src/components/BattleSummary.tsx#L50-L72) — `civic-role-reveal`, three duty titles, "Walk the Civic Quarter".
- [src/components/VettingSpeechOverlay.tsx](../../../src/components/VettingSpeechOverlay.tsx#L248-L526) — test ids and the verdict → duel state machine.
- [src/components/ImperiumWorld3DView.tsx](../../../src/components/ImperiumWorld3DView.tsx#L8455-L8714) — 3D HUD, approach hint; civic post entity actions (9331-9343).
- [src/App.tsx](../../../src/App.tsx#L468-L492) — `GUIDE_ANCHORS` + `scrollGuideAnchor`; `handleSelectObjective` (929-994); `startNewCampaign` (1019-1040); guide/panel wiring (2750-2860).
- [src/game/polityEngine.ts](../../../src/game/polityEngine.ts#L302-L350) — Vetting Agent and Legifer requirements; citizenship rewards (1234-1236); statement validation (1434-1441).
- [src/game/civicRoleEngine.ts](../../../src/game/civicRoleEngine.ts#L148) — role XP ladder and citizen duty definitions (171-260).
- [src/game/progressionGuideLayers.test.ts](../../../src/game/progressionGuideLayers.test.ts#L167-L233) — existing guided CTA assertions (Magistrate case has a ready duty only).

### Method

1. Read the docs that define the civic contract first, then the guide engine (`getGuidedNextStep`) top to bottom.
2. Traced each guided branch against its CTA in `App.tsx` (`handleSelectObjective`, `scrollGuideAnchor`) and the panel it targets.
3. Constructed reachable campaign states from the engine's own thresholds (vetting rewards at polityEngine.ts:1234-1236; XP ladder at civicRoleEngine.ts:148; stage derivation at progressionGuide.ts:151-194) rather than guessing.
4. Checked whether the first Arena step and the Domus step are reachable via guided paths, stage tabs, and the disclosure UI.
5. Compared the result with the documented first-session contract (civic-life-and-quarter.md core loop) and the arena rules.

### First-ten-minute trace (source trace, not a run)

| Step | What the source does | Reader verdict |
| :--- | :--- | :--- |
| 0. Title | 7 controls: Enter Imperium, Customize Citizen, Load Ledger, Watch Demo & Test, ◈ Aether Eclipse Overture, conditional Quick Resume; caption "Starts with a default citizen" | weak first-run story (GP-07) |
| 1. Enter Imperium | `startNewCampaign` → `setTheater('world3d')`, screen 'playing' | strong |
| 2. Gate of Initiation | approach hint, near-examinator bubble, 4 inquiries, wrong verdict returns to the same inquiry | strong |
| 3. Regula Octava | `vetting-duel-cta-world` → BattleTransition → CombatArena3D duel | strong |
| 4. Win | `civic-role-reveal`: role name, latin, verb, three duty titles, "Walk the Civic Quarter" | strong |
| 5. First Citizen duty | guided CTA "Enter the Civic Quarter" → `anchor: civic-role-panel`; scrollIntoView; duty auto-opens | breaks world-first (GP-02) |
| 6. Seal a duty | "Take Post II — …" guided; "Next in the Quarter" with next post + Advance Cycle | strong |
| 7. Duties done | skill-point step → "Claim Your First Office: Vetting Agent" → Office tab, office pre-selected | strong |
| 8. Vetting Agent claimed | stage → Magistrate; guided becomes "Serve as Vetting Agent: open your duty docket" forever | **stall (GP-01)** |
| 9. First arena card | only inside collapsed "Milestones n/m"; unavailable to citizens | invisible (GP-03) |
| 10. Domus / Mädchen | no CTA; needs courtship inside a per-citizen collapsed `<details>` or a rank-3 office | invisible (GP-04) |

## Findings

| ID | Sev | Evidence | Impact / repro | Recommended fix |
| :--- | :--- | :--- | :--- | :--- |
| GP-01 | P1 | [progressionGuide.ts:422-437](../../../src/game/progressionGuide.ts#L422-L437): `if (stage === 'magistrate') { … return { title: \`Serve as ${role.name}: open your duty docket\`, cta: 'Open Civic Duties', anchor: 'civic-role-panel', focusDutyId: nextReadyCivicDutyId(campaign) } }` — no inner condition | Repro: claim Vetting Agent via the guided CTA (stage becomes magistrate), seal all three duties. Banner is unchanged; the CTA focuses the duty docket where all three read "Sealed this cycle". `nextReadyCivicDutyId` is then undefined. The guide has no route to Arena, a new office, or a cycle; only independent exploration leaves it. | Inside the magistrate branch: if no ready duty, return a new step — first the Arena card, then Domus/courtship; otherwise "Advance Cycle" or next office. Add a unit case: all three duty ids stamped for the current cycle → guided.title no longer starts "Serve as". |
| GP-02 | P1 | [progressionGuide.ts:368-372](../../../src/game/progressionGuide.ts#L368-L372) `cta: 'Enter the Civic Quarter' … anchor: 'civic-role-panel', focusDutyId: nextReadyCivicDutyId(campaign)`; [App.tsx:481-491](../../../src/App.tsx#L481-L491) `scrollIntoView({ behavior: 'smooth', block: 'center' })`; [CivicRolePanel.tsx:79-96](../../../src/components/CivicRolePanel.tsx#L79-L96) opens the duty and scrolls it after 80 ms | The first guided act after the duel is a page scroll off the 80vh 3D city onto a 2D decision card that is already expanded. The one verb the city teaches — "walk to a civic post" — is never exercised; the panels' click path becomes the norm. Same anchor after every duty ("Take Post II", 390-393). | Make the CTA a world step: anchor to the viewport, set a beacon on the matching `entity_civic_post_<i>`, and set `focusDutyId` only when the player enters the post (the existing entity-action path at ImperiumWorld3DView.tsx:9331-9343). Keep the panel link for people who scroll. |
| GP-03 | P1 | [progressionGuide.ts:634-643](../../../src/game/progressionGuide.ts#L634-L643) `id: 'first_arena' … cta: 'Open the Arena'`; [progressionGuide.ts:241-256](../../../src/game/progressionGuide.ts#L241-L256) arena tab only at magistrate; [CampaignObjectivesPanel.tsx:34-36](../../../src/components/CampaignObjectivesPanel.tsx#L34-L36) stage filters the list; its only entrance is the collapsed button at line 90 and expansion shows only `next.slice(0, 2)` (line 97); no guided branch mentions arena | At Citizen, `first_arena` is filtered out by `canAccessObjective`. At Magistrate the dead-loop banner hides it; the player must discover the collapsed "Milestones n/m" and expand it. The best 3D spectacle hook — the real-time show — is never named in the guided path, so the likely first real-time show never happens for a guide-follower. | After the first office claim (or after the Citizen duty cycle), make the guided step `first_arena`: theater `polity`, `politySubTab: 'arena'`, CTA "Open the Arena" (guidedSubTab already allows arena at Magistrate — CampaignObjectivesPanel.tsx:39-45). Add a unit assertion and keep the milestone copy. |
| GP-04 | P1 | [progressionGuide.ts:188-189](../../../src/game/progressionGuide.ts#L188-L189) domus only if spouse, heirs, courtship, rank ≥ 3 or dominance ≥ 28; [241-256](../../../src/game/progressionGuide.ts#L241-L256) no `lineage` tab before that; [PolityView.tsx:909](../../../src/components/PolityView.tsx#L909) + [3040](../../../src/components/PolityView.tsx#L3040) courtship hidden inside a per-citizen collapsed `<details>` behind `canAccessStageFeature('courtship')`; [914, 1885](../../../src/components/PolityView.tsx#L914) Domus card only at domus/hegemon; the only hint is the hidden detail line at progressionGuide.ts:431 | After the office the guide only discusses duties. To open Domus the player must guess Polity → Citizens → pick a citizen → expand "Courtship & Matrimonium" (needs Courtship 60 + Affinity 45 + matching compass — PolityView 3038-3074) or take Legifer (26% dominance, 1 law, 1 mission, 110 DA — polityEngine.ts:327-350). No CTA, no visible subtab, no visible hint: Mädchen/heir content never appears in the first session. | Add a guided "Court a citizen to found a Domus" step (theater polity, citizens tab) that scrolls to and auto-opens the courtship block via a stable anchor; or make the Domus card visible-locked with exact unlock conditions and a CTA. |
| GP-05 | P2 | [CampaignObjectivesPanel.tsx:34-36](../../../src/components/CampaignObjectivesPanel.tsx#L34-L36): `const raw = nextObjectives(campaign, 32); const stageSafe = raw.next.filter(...); return { next: stageSafe, done: raw.done, total: raw.total }`; [progressionGuide.ts:756-760](../../../src/game/progressionGuide.ts#L756-L760) counts every objective; label at line 90 | A Citizen sees "Milestones n/m" where most of m is filtered out (arena, war table, dynasty, research …). The count can never reach m in that stage and reads as an unclearable backlog — a completion pull turned into noise. | Count over the stage-accessible list: filter `getCampaignObjectives(campaign)` with `canAccessObjective` before computing `done/total`; keep the raw list only for sorting. |
| GP-06 | P2 | [CampaignObjectivesPanel.tsx:73](../../../src/components/CampaignObjectivesPanel.tsx#L73): `<span className="hidden lg:inline …"> — {guided.detail}</span>` | At <1024 px the only explanatory text disappears: the Domus hint ("A ranked office or a courtship still opens Domus & Dynasty", progressionGuide.ts:431) and the "Advance Cycle reopens the posts" rationale live only in this span. Only the title and CTA remain. | Render the detail at all widths (wrap, or show it in an expandable); never gate the "how" behind a breakpoint. |
| GP-07 | P2 | [TitleScreen.tsx:77-130](../../../src/components/TitleScreen.tsx#L77-L130): Enter Imperium (77-84) calls `onStartCampaign` directly; the 26 s overture is the fifth control (111-119), labelled "◈ Aether Eclipse Overture"; caption at 132-134 "Starts with a default citizen" | A first-time player either clicks the brightest button and starts a default citizen with no story, or has to infer that a menu item named like a special feature is the authored prologue (docs/aether-eclipse-overture.md:3 says nothing plays on load and it is explicitly launched). "Watch Demo & Test" competes as a third first-run choice. | On first run, let "Enter Imperium" start the overture once (local flag, skippable) and then the campaign; retitle the button "Prologue — Aether Eclipse". Demote "Watch Demo & Test" and "Load Ledger". |
| GP-08 | P2 | [progressionGuide.ts:413-415](../../../src/game/progressionGuide.ts#L413-L415) omits the written pledge from the office CTA detail; [PolityView.tsx:3611](../../../src/components/PolityView.tsx#L3611) placeholder only: `State your pledge under … (min. 12 characters)...`; [polityEngine.ts:1439](../../../src/game/polityEngine.ts#L1439) rejection: `Candidate oath & doctrinal thesis must be at least 12 characters.` | The guided "Open Offices" lands on the application form with no mention that a 12-character oath is mandatory; typing a short answer fails only after submitting (button is not disabled for short text). Feels like a bug at a high-stakes ceremony moment. | Put the 12-character requirement and a one-line example in the guided detail; add an inline counter/ hint and keep the error text; optionally prefill a suggested oath. |
| GP-09 | P2 | [civicRoleEngine.ts:148](../../../src/game/civicRoleEngine.ts#L148) XP ladder `[0, 30, 70, 120, 180]`; citizen duty options award 10×2 or 16/18/24; Post III is gated `minRank: 2`; [progressionGuide.ts:377-394](../../../src/game/progressionGuide.ts#L377-L394) filters locked duties out before picking the next step; [CivicRolePanel.tsx:311-314](../../../src/components/CivicRolePanel.tsx#L311-L314) only says "unlocks as your role rank rises" | Taking the 10-XP option on Posts I and II leaves 20 XP and Post III locked (30 needed). `nextReadyDuty` becomes undefined, so the guide jumps to "Spend N Skill Point(s)" then "Claim Your First Office"; the only useful move, "Advance Cycle (reopens all three)", is in the panel only and no guide copy names it for this state. The guide-follower spends points that cannot raise XP. | When every remaining duty is rank-locked, return a step that says to Advance Cycle to reopen the posts (or how much XP is missing) instead of falling through to the Skill Tree. |

### What is already strong (keep)

- The in-world Vetting loop is authored: four inquiries, a refused verdict returns to the same inquiry, a clean run opens the duel, and the overlay lives at the Gate instead of in a modal dashboard ([VettingSpeechOverlay.tsx:248-526](../../../src/components/VettingSpeechOverlay.tsx#L248-L526); docs/civic-life-and-quarter.md:186-200).
- "Enter Imperium" drops the player straight into the 3D city, not a 2D hub — `startNewCampaign` sets `theater` to `world3d` ([App.tsx:1019-1040](../../../src/App.tsx#L1019-L1040)).
- Stage gating is real: vacating a stage hides its theatres, tabs and features rather than greying them out ([progressionGuide.ts:197-300](../../../src/game/progressionGuide.ts#L197-L300)) — the first ten minutes are not flooded.
- The post-duel `civic-role-reveal` names the role, its verb, and all three duty titles, with a "Walk the Civic Quarter" line into the world ([BattleSummary.tsx:50-72](../../../src/components/BattleSummary.tsx#L50-L72)).
- After a seal, "Next in the Quarter" is state-aware: next ready post + Advance Cycle in reach ([CivicRolePanel.tsx:257-317](../../../src/components/CivicRolePanel.tsx#L257-L317)); a CTA nonce reopens the same duty on repeat ([ImperiumWorld3DView.tsx:9449-9451](../../../src/components/ImperiumWorld3DView.tsx#L9449-L9451)).
- The guide step is derived from campaign state, never stored, so it resumes after reload; the Citizen branch correctly refuses to skip to the Skill tree while a post is still ready ([progressionGuide.ts:374-394](../../../src/game/progressionGuide.ts#L374-L394)).
- The office the guide names is the right first office (Vetting Agent, Rank 2, 20% Dominance, 80 DA) and is pre-selected in the Office tab (`PolityView.tsx:778`), with the affordability gate visible.

### Considered, then dismissed

- **Vetting Agent affordability is not a gate.** After the duel the player has +120 DA and 20 dominance (polityEngine.ts:1234-1236); the office needs 80 DA and 20% (302-325) — reachable with the guided CTA. Not a finding.
- **Forced 3D at `vetting` is intended.** `getAllowedTheatersForStage('vetting')` excludes the War Table and the arena by design (progressionGuide.ts:197-220); hiding them is correct for the first ten minutes.
- **The "Milestones" count is hidden during vetting** (CampaignObjectivesPanel.tsx:83) — the right time to hide it.
- **The Citizen CTA no longer skips Post II to the Skill tree** — W2-GP-01 from Wave 24 is in place (progressionGuide.ts:374-394) and covered by progressionGuideLayers.test.ts:187-217.
- **The wrong-answer loop in Vetting is not a soft-lock**: "Continue" returns to the same inquiry and the recorded state is preserved (VettingSpeechOverlay.tsx:396-460).
- **The War Table is absent at Citizen intentionally** (CLAUDE.md stage rules; progressionGuide.ts:197-220) — not a missing feature.
- **The Arena's auto-resolution is not a mismatch**: `gladiator_games` is a real-time show by design (docs/arena-breeding-gambling.md:17-19); turn-based AP combat is a separate system and outside this review.
- **Office pre-selection works**: `selectedOfficeId` defaults to `vetting_agent` (PolityView.tsx:778), so the guided office CTA does not make the player hunt.

### Where 2D chrome still competes with the 3D world

- The guide banner is welcome and compact (one row, above the theatre). It does not need removal; it needs to point *into* the viewport for the Civic Quarter step (GP-02).
- `civic-role-panel` directly below the 80vh canvas is **fine** as a decision aid once you are at a post, but the guided CTA's `block: 'center'` scroll makes the decision card the first thing you read after the duel.
- The world3d HUD already has landmark fast-travel (`world3d-landmark-<lmId>`), office chips and a "walk with WASD" hint (ImperiumWorld3DView.tsx:8455-8714); none of them marks the guided post. One "next duty" beacon would let the existing 3D affordances carry the guidance instead of a scroll.
- The title is the biggest 2D dominance: seven equal-weight controls before the world (GP-07). One primary "Enter Imperium" path that includes the 26 s overture would harden the intended opening beat.
- Vetting keeps its 2D overlay correctly inside the 3D Gate (compact speech bubble, not a fullscreen dashboard) — that is the model for the civic step.

## Wave-2 task

### W2-GP-87-01 — Re-arm the guided next step after the first office

**Goal.** From the moment the player claims Vetting Agent, `getGuidedNextStep` always names the next real move along the whole loop: the first Arena show after the duty cycle, then the courtship → Domus on-ramp — instead of returning one unconditional "Serve as …: open your duty docket" for every Magistrate state. (GP-01; the same branch is the place to fix GP-03 and GP-04.)

**Files.**
- `src/game/progressionGuide.ts` — inside the `stage === 'magistrate'` block, branch before the generic return when `nextReadyCivicDutyId(campaign)` is undefined: (1) the first_arena objective not done → return the arena step (theater `polity`, `politySubTab: 'arena'`, CTA `Open the Arena`); (2) arena done → a new "Court a citizen to found a Domus" step (theater `polity`, `politySubTab: 'citizens'`); leave the existing ready-duty return untouched.
- `src/game/progressionGuideLayers.test.ts` — new test cases for (1) and (2); keep the existing Magistrate case (lines 219-233) passing.
- `src/components/CampaignObjectivesPanel.tsx` — in the same pass, compute `done/total` from the stage-filtered objectives (GP-05).
- Do not edit the arena, the civic role engine, the courtship threshold, or any screen layout.

**Acceptance (commands to be run in Wave 2; not run in this review).**
- `./node_modules/.bin/tsx --test src/game/progressionGuideLayers.test.ts` — new cases pass: (a) a Magistrate fixture whose `civicRole.dutyCycles` stamps all three current-cycle duty ids (from `civicRoleDuties(campaign)`) and whose `civicRole.lastResult` is this cycle → `guided.cta === 'Open the Arena'` and `guided.politySubTab === 'arena'`; (b) the same fixture plus the first-arena condition satisfied → the guided title mentions Domus (or courtship) and the CTA is a polity route; (c) the pre-existing "a Magistrate CTA lands on the role panel and its first ready duty" is unchanged.
- `./node_modules/.bin/tsx --test src/game/progressionGuide.test.ts` — existing stage-sequence assertions unchanged.
- `grep -n "stage === 'magistrate'" src/game/progressionGuide.ts` — shows at least one state branch before the generic "Serve as" return.
- Manual check after the unit gate: `npm run dev` → load the app → use the browser console to set a saved campaign at the above fixture → the guided banner CTA reads `Open the Arena` and lands on the Arena tab.

**Out of scope.** No new screens, no restyle, no arena or economy changes, no civic-role XP tuning, no new E2E server run, no edits outside the three files above (plus this report's seat).

**Runner-up.** W2-GP-87-02 — make "Enter the Civic Quarter" a world-first arrival (GP-02): anchor the guided CTA to the 3D viewport, place a beacon on the matching `entity_civic_post_<i>`, and defer `focusDutyId` until the player enters the post. Bigger UI surface and an E2E dependency, so it follows the state-branch fix.

## Confidence

**Confidence: medium.** All nine findings are traced to the current source and docs with line references; the first-session trace is a static call-flow reading, not an observed run. The severity ranking is a reading judgement, not a measured drop-off.

**Unverified:**
- No runtime playthrough, no `npm test`, no `npm run lint`, no `npm run build`, and no E2E were run (wave read-only rule; 18 seats concurrently).
- "First ten minutes" time budget is inferred from step count, not timed.
- GP-01/GP-04 assume no other screen (e.g. CompanionChatDrawer, aiContext) already surfaces the Arena or courtship strongly enough to compensate; those were only grepped for the guide helper, not reviewed as alternative paths.
- GP-08 assumes the 12-character error toast is the first feedback (the form has no inline counter); the actual post-submit UI was not inspected in a browser.
- Exact responsive behaviour at <1024 px (GP-06) is inferred from the Tailwind class, not screenshotted.
- Accessibility and motion details of the vetting overlay beyond test ids were taken from docs/civic-life-and-quarter.md, not audited.
- The Arena "first arena card" naming: `first_arena` in progressionGuide.ts is an objective; the in-arena card itself was not reviewed (other seats own arena visuals).
- Line numbers reflect the shared, dirty tree at read time (21:42–21:58, 2026-12-23) and may drift after other seats land.

Only file written is this report. No app/tests/git changes.
