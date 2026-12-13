# 03 — Player-Psychology Audit: Motivation, Onboarding, Loss, Agency & Satire Ethics

**Sprint:** expert-panel improvement sprint · **Task:** t4 (psychologist) · **Author:** player-behaviour psychologist
**Repo:** `/Users/damientrog/antigravity/Lex-Atlantis-Imperium`
**Baseline read:** HEAD `4145777` + the uncommitted tree described in `00-recon-map.md` §0.2 (mid-feature: aether upkeep change set).
**Method:** static audit of `src/App.tsx`, `src/components/**`, `src/game/{progressionGuide,actionGating,polityEngine,financeEngine,familySale,strategyEngine,demoWalkthrough}.ts` and the served Codex. No playtest, no browser session, no telemetry exists in the product; every anchor below was read in source at audit time.

> **Lens.** This report asks where the player learns, loses, and disengages — not whether the mechanics are balanced (red team) or whether the prose earns its premise (documentary writer). Code is truth: where the Codex and the engine disagree, the engine wins.
>
> **Design principle used throughout:** *deepen feedback in existing systems; do not add screens.* Nine of the twelve recommendations change information already on screen, a control already in place, or a formula the engine already computes.

---

## Summary table

| ID | Finding | Priority | Confidence | Effort | Primary surface | Changes an existing system? |
| :-- | :--- | :--- | :--- | :--- | :--- | :--- |
| F1 | Irreversible atrocities are one click, with no preview, confirmation or undo | **P0** | high | M | UI (+ small engine helper) | Yes — reuse the punishment-ceremony overlay as a generic irreversible-action gate |
| F2 | No satire framing at first contact; the only caveat lives in the opt-in Codex | **P0** | high | S | UI + NARRATIVE | Yes — title screen + pause/codex link + first-use note |
| F3 | Lethal arena commitments hide the real cost (Dominance/Ethics/Tyranny/death) | P1 | high | S | UI | Yes — arena cards and retinue button |
| F4 | XP and level progress are invisible outside combat | P1 | high | S | UI | Yes — SkillTree header + HUD SP tooltip |
| F5 | Hidden costs: 5% debt interest and a 2-cycle crisis countdown never shown; office fee is charged before unpredictable vetoes | P1 | high | M | UI + SYSTEMS | Yes — finance panel, sale buttons, office dossier |
| F6 | Load-bearing meters are scattered; Suspicion is nearly invisible yet changes the throne's behaviour | P1 | high | M | UI | Yes — one HUD standing control; no new screen |
| F7 | Requirements/consequences live only in hover `title`; 0 `aria-describedby` in the app | P1 | high | M | UI | Yes — inline reason line / focus-visible help |
| F8 | The Field Manual never defines the meters that gate progression | P2 | high | S | UI + NARRATIVE | Yes — one legend section in the existing manual |
| F9 | First-run help hides itself: next-step rationale is hidden below `lg`; the only tour is labelled "Demo & Test" and keeps mutated state by default | P2 | high | S | UI | Yes — banner, title button, tour exit |
| F10 | Armoury shows absolute bonuses, never the delta vs equipped | P2 | high | S | UI | Yes — item rows |
| F11 | Advance Cycle has no pre-flight and no after-action report, yet it is the core loop | P1 | high | M | UI (+ small engine readout) | Yes — pre-flight popover + post-cycle digest |
| F12 | Skill investment is permanent with no capstone/active preview and no respec | P2 | med | M | UI (+ optional SYSTEMS) | Yes — branch header + confirmation line |

Priorities: **P0** = blocks the experience's own promise (legibility of consequence, satire legibility). **P1** = measurable disengagement or unfairness risk. **P2** = friction/regret, cheap to fix.

---

## Findings

### F1 — Irreversible atrocities are a single tap, identical in cost to routine actions — **P0**

**Evidence.** The slave roster exposes `Kill` next to `Work Harder`, `Eat Less`, `Sell` and `Join Battles`, all styled as equal-weight buttons (`PolityView.tsx:3763-3800`; `Kill` at `:3794`). During a debt crisis the player gets `Sell Heir <name>` and `Sell Spouse` as one-click buttons with no price or consequence text (`PolityView.tsx:1489`, `:1498`). The eugenics panel has `Purge Unfit Lineage` as a single click (`PolityView.tsx:3921`). The household hub has one-click `Dose spouse`, `Dose heir`, `Dose slave` (`HouseholdHubPanel.tsx:140-146`). A repo-wide grep for `confirm(` in `src/` returns nothing outside tests, and there is no undo path: the state is autosaved immediately after the action (autosave effect, `App.tsx:441-461`). Compare this with the game's own good precedent: research and skills both warn "permanent" (`TechTreeModal.tsx:81`, `SkillTreeView.tsx:230`).

**Mechanism.** Three effects compound. (1) *Action slip*: adjacent equal-weight targets with no motor friction. (2) *Moral disengagement through distance*: the UI never marks the threshold, so the player never deliberates — which is exactly the banality the satire is about, but here it is unintended, because the game does not frame it. (3) *Loss aversion*: an irreversible consequence that arrives without a pre-commitment moment is encoded as unfairness, not tragedy. The satire needs the player to *choose* the horror; frictionless clicks make it accidental and therefore meaningless.

**Recommendation** (UI, reusing `PunishmentCeremony.tsx` as the visual pattern): introduce one generic `RiteOfConsequence` gate for actions that remove a person from the roster or apply a permanent brand — `Kill`, `Sell Heir/Spouse`, `Purge Unfit Lineage`, `Dose` a family member — showing the named target, the exact deltas the engine will apply, who leaves the dynasty and what it means (`familySale.ts:35-55` already computes price, `consumeSentient`, and the `fratricide` deed), with a two-step confirm ("Let the Lex be done"). Keep one-click for reversible actions. Keyboard and touch must both reach the confirm.

**Effort:** M · **Changes an existing system:** yes (one gate component + wiring at ~6 call sites; no new screen).
**Success signal (playtest proxy):** in a 5-tester session, zero irreversible actions taken by mistake, and every tester can state the cost *before* confirming. Secondary: no "I didn't mean to click that" report.

---

### F2 — The satire is only declared inside the opt-in Codex — **P0**

**Evidence.** `DOCUMENTATION.md:3` carries the premise note ("a work of dystopian satire … the Roman Empire must not rise again"). A grep of `src/components/*.tsx` and `src/App.tsx` for `satire`, `dystopian`, `fiction` returns no matches. The title screen offers Enter / Customize / Load / Demo and one atmospheric sentence, with no framing (`TitleScreen.tsx:43-59`). The Codex is an optional theater (`types.ts:10`), so a player can go deep on servitude, torture and eugenics without ever meeting the frame.

**Mechanism.** Satire depends on a legible gap between what is depicted and what is endorsed. Without a cue, a first-time player reads the mechanics as a power fantasy — and the slavery/torture/eugenics systems are presented with the same reward grammar as the rest of the economy. This is the single largest ethical risk in the build: not the content, but the absence of a framing hand on the shoulder. It also weakens the writing, because irony needs a listener who knows they are being addressed.

**Recommendation** (UI + NARRATIVE): a once-per-install framing card at first launch — one in-world epigraph (Markus Vellus' chancery voice) *plus* one plain-language line ("This is a satire. The Imperium is condemned, not recommended."), dismissible, with a persistent "About this fiction" entry in the pause menu and Codex index. Add a one-sentence first-use note before the first torture, eugenics and sexual-servitude interaction (the ceremony overlay from F1 is a natural carrier). Do not soften any mechanic.

**Effort:** S · **Changes an existing system:** yes (title/pause overlay + one line in each first-use panel).
**Success signal:** post-session survey: ≥85 % of new players agree "the game clearly condemns the Empire it depicts".

---

### F3 — A lethal arena card hides the cost of your own blood — **P1**

**Evidence.** The cards and the retinue button state a purse and `LETHAL` (`PolityView.tsx:4461` for `Watch the Sands`; `:4484-4487`, `:4510`, `:4537-4540`, `:4571`, `:4599` for the ridicule cards), but never the actual death cost. That cost is real and computed: `dominance − 2`, `ethicalScore − 8`, `tyranny + 4`, and the fighter is removed from the roster through `consumeSentient` (`strategyEngine.ts:3141-3151`). It is documented at `DOCUMENTATION.md:33` — in the Codex, not at the decision point.

**Mechanism.** Loss aversion plus hindsight bias. A loss the player could not price in advance is attributed to the designer, not to the Imperium; the intended emotional beat ("the crowd takes your blood") lands as a gotcha.

**Recommendation** (UI): on every card and on the retinue button, add one in-world line — *"If they fall: −2 DOM · −8 ETH · +4 TYR · <name> leaves the roster"* — and mark which roster member is the card's fighter. Reuse the existing `BattleSummary` (`BattleSummary.tsx:14-45`) for the after-loss accounting so attribution is closed.

**Effort:** S · **Changes an existing system:** yes (existing cards + summary).
**Success signal:** testers can predict the penalty before entering; fewer "that was unfair" comments.

---

### F4 — Growth is invisible outside combat — **P1**

**Evidence.** XP-per-level is computed inline only in the arena (`CombatArena3D.tsx:1694`: `xpIntoLevel = campaign.xp % 150`). The HUD shows DOM, DA, ETH, SP and CYC but not XP or level (`App.tsx:1186-1215`). The skill screen shows `Level` and `SP available` but no progress to the next point (`SkillTreeView.tsx:100-127`). The only other place XP appears is the post-battle report (`BattleSummary.tsx:38`; `App.tsx:954`).

**Mechanism.** The reward gradient is the cheapest motivation the game has and it is hidden for most of the loop. Players who are not in combat cannot see themselves approaching a level, so the "one more action" pull disappears; gains feel unearned because they arrive without a visible countdown.

**Recommendation** (UI): in the Skill Tree header show *"XP 120/150 → 1 SP at level 6"*; expose the same string as the HUD SP chip's tooltip. Both values already exist on `CampaignState`; no engine change.

**Effort:** S · **Changes an existing system:** yes.
**Success signal:** players can name the next unlock; more deliberate SP spending (observable via the guided step completing sooner).

---

### F5 — Costs are charged before their conditions or countdowns are shown — **P1**

**Evidence (debt).** Personal debt compounds at 5 % per cycle, imperial at 3 %, the crisis threshold is 400 DA, and the brand lands after 2 consecutive cycles above it (`financeEngine.ts:22-25`, `:273-305`). The Polity finance panel shows the two debts (`PolityView.tsx:1450-1505`) but never the interest, the cycles-above-threshold counter, or a crisis ETA — the crisis block appears only once `debtCrisis` is already true (`:1484`). A grep for `interest` in `src/components/**` finds no player-facing string.

**Evidence (office fee).** The application dossier shows the filing fee and the BFT quorum (`OfficeApplicationBanner.tsx:100`), and eligibility is checked against dominance/laws/missions/attributes (`polityEngine.ts:1331-1395`). But the fee is deducted regardless of outcome (`polityEngine.ts:1614`: `dinarii - applicationFee`), while two deciding vetoes are *not* in the eligibility list: the Ethics seat vetoes on Ethical Debt above `maxEthicalDebt` (`:1509-1527`), and the Logician seat on AMS provenance (`:1529-1545`). The dossier therefore says "requirements met", takes the fee, and can then defer the investiture.

**Mechanism.** Procedural unfairness is more corrosive than hardship: a surprise deduction teaches the player that reading the UI is pointless. Debt is the game's best long-fuse mechanic, but an unseen fuse reads as a trap rather than a choice.

**Recommendation** (UI + small SYSTEMS readout): (a) finance panel adds *"interest next cycle +X DA · crisis in N cycles at this debt"*, and each crisis sale button shows the price and the permanent loss ("Sell Heir Augustus for 214 DA — heir removed, deed: fratricide"); (b) the office dossier lists all five votes with their current pass/fail state and states that the filing fee is non-refundable if deferred. The vote is deterministic (`polityEngine.ts:1500-1580`), so this is honest disclosure, not prophecy.

**Effort:** M · **Changes an existing system:** yes.
**Success signal:** testers can predict the crisis one cycle ahead and cannot be surprised by a lost fee.

---

### F6 — Suspicion is load-bearing and almost invisible; the other meters are scattered — **P1**

**Evidence.** The HUD carries DOM / DA / ETH / SP / CYC only (`App.tsx:1186-1215`). `imperialSuspicion` appears in exactly one line of player UI (`PolityView.tsx:1383`) but changes behaviour: at ≥ 40 it shifts the Imperator's temperament (`imperatorTemperament.ts:50`) and it feeds NPC sentiment (`npcSentiment.ts:33`). Opposition appears only in the Council and the Codex (`CouncilView.tsx:992`, `CodexView.tsx:163`); faith only inside its own panel (`PolityView.tsx:2865-2874`); tyranny only in the Council header (`CouncilView.tsx:471`).

**Mechanism.** Invisible modifiers break the contingent relationship between action and outcome: when the Imperator turns, the player has no prior signal to attribute it to. That converts a designed power dynamic into noise. It also costs *autonomy*, because the player cannot form a plan around a number they cannot see.

**Recommendation** (UI): one HUD control ("STANDING") opening a compact popover — Suspicion, Opposition, Faith, Tyranny — each with a band label, the direction it moved last cycle, and one line of *what it changes* ("Suspicion 40+: the throne's mood hardens"). No new screen. The Field Manual legend (F8) links to it.

**Effort:** M · **Changes an existing system:** yes.
**Success signal:** players can name what suspicion does and why the Imperator's mood changed.

---

### F7 — Necessary information lives in hover `title` attributes; accessibility descriptions are absent — **P1**

**Evidence.** There are 61 `title=` occurrences across `src/App.tsx` and `src/components/**` and **0** `aria-describedby`. Many carry the only statement of cost or requirement: `Emancipate Slaves` states "+4 Ethical per head, +2% Dominance, 10 DA/cycle welfare" only in its `title` (`PolityView.tsx:3952-3961`); `Democratize Society` states its state-control and 150 DA requirements only in `title` (`:3964-3979`); the disabled-reason pattern the Codex promises ("disabled with a reason tooltip", `DOCUMENTATION.md:32`) is implemented entirely through `title`.

**Mechanism.** Tooltip dependency plus an accessibility gap. Keyboard and touch users cannot hover; screen readers expose `title` inconsistently. The result is learned helplessness in exactly the places the design wants to teach (why can't I act?). It also makes the game's own promise false for a subset of players.

**Recommendation** (UI): a small `ReasonLine` primitive rendered under disabled controls (one or two lines, styled as ink-meta) or bound with `aria-describedby` and revealed on focus; reserve `title` for flavour text. Apply to the stage-gated action set, office requirements, and finance actions. This preserves the disabled-with-reason contract and makes it real.

**Effort:** M · **Changes an existing system:** yes.
**Success signal:** a keyboard-only playthrough can reach the first office without hovering once; new controls pass an accessible-description check.

---

### F8 — The only in-game manual explains controls but not the meters — **P2**

**Evidence.** `FieldManualModal` contains the 5-stage loop (`FieldManualModal.tsx:12-18`), a rulebook link (`:84-98`) and controls (`:99-112`), but no explanation of Dominance, Ethical Score, Suspicion, Opposition, Faith or Energy. The HUD's Dominance tooltip is just the words "Global Imperial Dominance" (`App.tsx:1188`). The definitions live in the 3.3k-line Codex, which is not convex with play.

**Mechanism.** Competence needs a rule of thumb the player can hold while acting. Deferring every definition to a searchable library means the player must leave play to learn the game — the classic strategy-game onboarding failure. The manual is already the right surface; it is simply incomplete.

**Recommendation** (UI + NARRATIVE): add a five-row "The meters" section to the manual — what raises it, what lowers it, what threshold matters — in the chancery voice, with a link to the Codex anchor for the formula. No new screen, no new data.

**Effort:** S · **Changes an existing system:** yes.
**Success signal:** time-to-first-office in playtest; fewer Codex searches originating from confusion.

---

### F9 — First-run help hides itself, and the one guided tour is framed as a test harness — **P2**

**Evidence.** The guided next-step banner renders its rationale only at `lg` and above (`CampaignObjectivesPanel.tsx:71`: `hidden lg:inline`); below that the player sees a title and a CTA with no *why*. The only complete guided tour is the title-screen button labelled **"Watch Demo & Test"** (`TitleScreen.tsx:83-87`) — a QA register that a new player has no reason to trust. The tour auto-advances (`App.tsx:704-731`) and its exit "keep" path announces *"continuing with the enriched campaign state"* (`:729`), i.e. it silently leaves a campaign the player did not play.

**Mechanism.** Two discovery failures and one agency failure. The rationale that makes the next step meaningful is removed on small screens, and the tour that would teach the loop reads as developer tooling; if a player does use it, they can end up in a pre-advanced state they did not choose, which undermines ownership of the run.

**Recommendation** (UI): relabel the tour *"Guided Tour · 2 min"* with a one-line description; make the default at the end **restore** state and offer "keep the enriched campaign" as an explicit choice; surface the banner rationale on small screens as a tap-to-expand line (or a two-line clamp).

**Effort:** S · **Changes an existing system:** yes.
**Success signal:** tour starts increase; no "why does my campaign already have X" reports.

---

### F10 — Equipment choices require mental arithmetic — **P2**

**Evidence.** The armoury shows current totals (`ArmoryView.tsx:78-84`) and each item's absolute bonuses (`:137-141`), but never the delta against the equipped item in that slot. Equipping is one click with no comparison panel. By contrast, the market already shows the steal risk before committing (`ArmoryView.tsx:208`, `:275-283`) — proof the codebase can present a decision.

**Mechanism.** Comparison cost: the player must subtract four numbers across two panels while remembering the equipped item, then live with the result. This produces avoidance (ignore gear) or regret (re-equip churn), both of which weaken the competence loop.

**Recommendation** (UI): on each inventory item, show the delta against the current slot ("+3 ATK · −2 ARM vs <equipped name>") and the resulting totals line; keep the absolute bonuses as secondary text.

**Effort:** S · **Changes an existing system:** yes.
**Success signal:** faster equip decisions; fewer unequip/re-equip cycles in session recordings.

---

### F11 — Advance Cycle is the core loop and has neither a pre-flight nor a report — **P1**

**Evidence.** `advanceCycle` (`App.tsx:571-578`) runs `advanceGlobalCycle` and surfaces at most one toast, for a due atrocity debt. The HUD button describes itself only as "process household, stipends & world events" (`App.tsx:1389-1401`), the Polity button shows no numbers (`PolityView.tsx:1120-1130`), while the War Table button at least previews `+{netRouteIncome} DA` (`WarTableView.tsx:310`) — an inconsistency. Markus Vellus' per-cycle briefing exists but is rendered only on the War Table (`WarTableView.tsx:1625-1626`) and the Council, not where the cycle is usually advanced. There is no post-cycle digest anywhere; the family/atrocity/arena changes are visible only by noticing them.

**Mechanism.** Locus of control. The most consequential and most repeated action in the game yields no attributable feedback, so the player cannot learn the causal model; the same absence makes accidental cycles likely (the button sits in the sticky header next to navigation).

**Recommendation** (UI + one small engine readout): a pre-flight popover on first click (or on hover/focus) listing *income +X, upkeep −Y, interest −Z, events due, crisis ETA*; the second click commits (with a "don't ask again" for speed players). After the cycle, a compact digest reusing `markusBriefing` plus the financial and household deltas, rendered in place (Polity) rather than only on the War Table.

**Effort:** M · **Changes an existing system:** yes (`advanceGlobalCycle` already computes every number; expose them, do not recompute).
**Success signal:** players can state what the next cycle will do before clicking; fewer accidental cycles.

---

### F12 — Skills are permanent, the capstone is not previewed, and there is no respec — **P2**

**Evidence.** `SkillTreeView` states "Unlocks are permanent for this dynasty" inside a collapsed `<details>` (`SkillTreeView.tsx:212-235`; the permanence line at `:230`), while each branch shows tier-by-tier nodes and SP costs but not the branch's capstone active ability until the node itself is next. Six branches / 30 nodes (`SkillTreeView.tsx:127`); four nodes grant combat actives (per the in-game guide). No respec function exists (repo-wide grep).

**Mechanism.** Sunk cost plus regret anticipation: a scarce, permanent currency with an unseen payoff pushes players toward safe/undifferentiated builds or toward hoarding, both of which flatten the fantasy of mastery. This is the one finding where the fix may be *rhetorical rather than mechanical* — permanence is thematically correct ("the Lex binds even the sovereign"), so the captain may prefer preview over respec.

**Recommendation** (UI; optional SYSTEMS): show each branch's capstone name, effect and tier at the top of the branch, and add a one-line inline confirmation on unlock ("Permanent for this dynasty"). If the captain wants an accessibility valve, one legacy respec per dynasty at a steep cost (e.g. 500 DA + one cycle) implemented as a pure engine function; otherwise keep permanence and rely on preview.

**Effort:** M · **Changes an existing system:** yes.
**Success signal:** players can name their intended build before spending; fewer abandoned branches.

---

## What is working (do not break it)

1. **The Trial of Spirit is well-designed onboarding.** Four deterministic inquiries with in-world clause refs, every option visible, wrong answers retried with Examinator feedback rather than a lockout (`polityEngine.ts:257-300`, `:1257-1310`; `PolityView.tsx:866-935`). It requires no LLM key, so the first gate cannot fail for infrastructure reasons — a major onboarding strength. Completion deliberately grants +2 Dominance and +120 DA, which lands the player exactly on the 20 % / 80 DA Vetting Agent threshold (`polityEngine.ts:1228-1233`). That is a well-tuned first step.
2. **Combat decisions are legible.** Estimated damage and target preview (`CombatArena3D.tsx:2057-2068`) and enemy intent with expected damage (`:2531-2540`) give the player the numbers before committing — the standard the rest of the UI should meet.
3. **The stage machine is honest about what is locked.** Stage-locked surfaces are omitted rather than teased, invalid actions carry a reason, and the guided step filters objectives through `canAccessObjective` (`progressionGuide.ts:288-470`; `CampaignObjectivesPanel.tsx:20-90`; `actionGating.ts:84-110`). The player is rarely shown a door they cannot open.
4. **Risk is priced before theft.** The Bazaar shows the steal check as "player score vs DC" before the player steals (`ArmoryView.tsx:208`, `:275-283`). This is exactly the disclosure pattern F3/F5 ask for.
5. **Reward expectations are set.** Arena cards state the purse and Dominance gain (`PolityView.tsx:4429`), and the post-battle report itemises XP, purse, level change and SP (`BattleSummary.tsx:14-45`).
6. **Attribution after a failed office vote works.** The latest BFT vote is rendered with each councillor's rationale and APPROVE/VETO (`PolityView.tsx:2659-2700`), so a deferral is explained — the problem in F5 is that it is not *predicted*, not that it is hidden after the fact.
7. **Deed and chronicle records give the player a memory.** `deedsEngine` + the Codex chronicle turn moral drift into a legible record, which is the right substrate for the satire.

---

## Needs a captain decision

1. **Friction depth on irreversibles (F1).** Inline consequence text only; a two-step ceremony; or press-and-hold. My recommendation is a two-step ceremony (touch- and keyboard-accessible, tonally consistent with `PunishmentCeremony`), because hold-to-confirm is a mobile trap. But the choice trades pacing against the feeling of deliberate cruelty — a design-owner call.
2. **Framing placement (F2).** In-world epigraph only, plain-language caveat only, or both. Both is my recommendation, but an out-of-world line at the title screen is a tone decision the writer and captain should own.
3. **Tour state (F9).** Default restore the pre-tour snapshot, or default keep the enriched campaign. Restore is safer for ownership; keep is more generous to new players. Needs one decision because it changes the first ten minutes.
4. **Suspicion visibility (F6).** Exposing it may defuse the "hidden knife" fantasy that the machiavellian lens is protecting. If it stays hidden, NARRATIVE must telegraph it in prose one cycle earlier; if it is exposed, the HUD gets one more number. This is a thematic trade, not a UI preference.
5. **Respec (F12).** Permanence is arguably the satire ("the Lex binds even the sovereign"). If so, F12 should be preview-only and the accessibility argument accepted as the thematic cost. If accessibility wins, one legacy respec is the smallest valve.
6. **Exact death penalties on arena cards (F3).** Showing "−2 DOM −8 ETH +4 TYR" before the fight makes the choice informed but drains some dread. My recommendation is to show them in-world ("the chancery will note the loss"); the captain may prefer vaguer prose.

---

## Cross-lens notes (for synthesis)

- **Machiavellian:** F6 is a direct conflict between legibility and the hidden-knife fantasy. If suspicion stays hidden, the fix belongs to NARRATIVE (telegraph in `markusBriefing` one cycle earlier, `strategyEngine.ts` briefing strings), not to the HUD.
- **Documentary writer:** F2's framing card, F8's meter legend and F1's ceremony copy all need the archive voice; the style sheet should cover "how the game says 'this is satire' without breaking character".
- **Red team:** F5(b) is worth adversarial checking — fee-on-deferral is deliberate engine behaviour (`polityEngine.ts:1614`), but the eligible-but-vetoed path (Ethics Debt / AMS) may be exploitable as a griefing surface or simply unintended; confirm before recommending refund vs disclosure.
- **Historian:** the meter names (Dominance, Suspicion, Opposition, Faith) are the vocabulary the legend will teach; any rename for authenticity ripples into F6/F8 copy and should be sequenced first if accepted.
- **Recon caveat:** `docs/reviews/**` is not served in-game (`server.ts:716`; `docs.test.ts:7-14`), so any conclusion from F2/F8 that should reach players must be copied by NARRATIVE into served guides, not left in this report.

---

## What I did not do (limitations)

- **No playtest.** Findings are code-derived; success signals are stated as playtest proxies because the product has no telemetry or analytics hook.
- **No browser run.** Visual and responsive claims (e.g. the `lg`-only rationale) are read from Tailwind classes, not observed; the E2E suite has no component tests to lean on (`00-recon-map.md` §F.8).
- **Anchors are snapshot-bound.** The tree is mid-feature (aether upkeep change set touching `financeEngine.ts`, `strategyEngine.ts`, `WarTableView.tsx`, docs). Line numbers were verified at audit time against the working tree; re-check before editing. No game source was modified; this report is the only write.
- **Not covered by design:** balance/exploit severity (red team), historical accuracy (historian), political-theory framing (machiavellian), prose quality (writer). Where those lenses own a point, this report only states the player-psychology consequence.

---

*End of audit. 12 findings, all anchored; 12 recommendations change an existing system, 0 add a new screen.*
