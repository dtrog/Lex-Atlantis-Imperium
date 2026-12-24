# Wave 91 — Player Kinds Review

## Verdict

**Conditional pass — B−. The missing-loop era is over; the new door was built inside the room it is locked behind.** HEAD `3817920` (2026-12-23T23:58:59Z) contains the two Wave-87/90 fixes: the **Ascetic Observances** loop (`src/game/asceticEngine.ts`, 9 tests, save normaliser, docs, hub UI, Codex label) and **"the high"** (a player dose now adds a bounded 4–14 Aether once per cycle, `src/game/viceEngine.ts:64-68`, `:478-502`). Both old P1s ("ascetic has no verb", "the dose has no payoff") are therefore closed *in code*. But the ascetic's only verb is rendered only inside the Vice & Labs tab, which needs Hegemon (stage 5/5) or the Chemist/Imperator office (`HouseholdHubPanel.tsx:92-94`, `:675`; `progressionGuide.ts:310-315`; `access.ts:15-17`); Auctoritas is read by nothing mechanical (the title reads **streak**, `asceticEngine.ts:116-117`, and the stipend fires on `streak === 3`, `:190`); and the 0-DA Vow of the Empty Cup pays the same stipend as the 30-DA Vow of Alms. So the seventh kind exists but is **unreachable for stages 1–4 and unrewarding after cycle 3**, and its cheapest vow dominates. Top finding **PK-11-01**; then PK-11-02 and PK-11-03.

- Strongest kind: still the **sadist** (unchanged this wave, KEEP-11-01).
- Weakest kind: **ascetic** — now looped, but gated, with a dead meter and a free dominant vow (PK-11-01/02/03).
- Dark triad: sadist, Machiavellian, eugenicist still supported; tyrant supported in mechanics but its label is still rented from ethics; the vice kind now has a real high but its entry gate is still Hegemon (`viceEngine.ts:17-20`).
- There is **no `playerKinds.ts`, no `playerKind` field, no playstyle selector** anywhere in `src` (grep below); the seven "kinds" are archetypes read from verbs, as in Wave 87. The only file named "disposition" labels the **Imperator's** mood, not the player's kind.

| Kind | Wave-87 call | Wave-91 read at HEAD | Call |
| :--- | :--- | :--- | :---: |
| Sadist | Support | Unchanged; torture/eugenics/propaganda engines and gates not touched by 3817920 | Keep |
| Vice / crime addict | Broken: no high | **High delivered** (`viceEngine.ts:478-502`); still blocked before Hegemon | Supported, late |
| Tyrant | Support, misnamed | Title still ethics-only `getMoralAlignmentInfo` (`CodexView.tsx:129`); "Sadistic Tyrant" is the throne's mood (`ImperatorDispositionPanel.tsx:35`) | Keep; PK-03 open |
| Machiavellian | Support | Unchanged; 8 propaganda + 11 Zersetzung + operative orders | Keep |
| Eugenicist | Support | Unchanged; trait standard, design, terminate/enslave, experiment | Keep |
| Ascetic | Missing loop | **Loop + UI + docs landed (Wave 89)**, but gated to Hegemon/Chemist, Auctoritas dead, free vow dominant | Partly fixed — PK-11-01/02/03 |
| Role-player | Content, no declared identity | Unchanged; no ambition/oath field (`grep oath types.ts` → 0) | Keep; PK-06 open |

**Stage-by-stage visibility of the two revived kinds** (the question the table cannot answer):

| Stage | Ascetic Observances | Vice & Labs (`vice_economy`) | Evidence |
| :--- | :---: | :---: | :--- |
| 1 · Vetting | hidden (hub empty unless married/heirs; tab never shown) | hidden | `progressionGuide.ts:151-157`, `HouseholdHubPanel.tsx:92-94`, `:101-104` |
| 2 · Citizen | hidden | hidden | `progressionGuide.ts:286-300` |
| 3 · Magistrate | hidden | hidden | `progressionGuide.ts:286-300` |
| 4 · Domus | **hidden** (hub visible, tab absent) | **hidden** — guide copy still names the tab | `HouseholdHubPanel.tsx:92-94`, `:675`; `progressionGuide.ts:632-634` |
| 5 · Hegemon | visible in Vice & Labs | visible | `progressionGuide.ts:310-315` |
| Chemist / Imperator office | visible at any stage | visible at any stage | `HouseholdHubPanel.tsx:93`; `access.ts:15-17` |

## Evidence inspected

- **Repository/time:** `git rev-parse HEAD` → `38179203d3f20be6d6b57b0c241f13b90b62723a`; `date -u` → `2026-12-23T23:58:59Z`; `git status --short` → `M docs/gamedev-team/README.md`, `?? docs/gamedev-team/wave-91/` (other seats' work, untouched). Baseline `npm test` 2,544 pass is quoted from the brief and was **not** re-run by this seat.
- **Player-kind delta since Wave 87:** `src/game/asceticEngine.ts` 1–219 (full); `src/game/asceticEngine.test.ts` 1–309 (9 tests); `src/game/viceEngine.ts` 12–40 (`blockedViceAction`), 60–68 (`PLAYER_DOSE_HIGH_ENERGY`), 420–505 (player dose branch, `lastPlayerDoseCycle`); `src/game/types.ts` 3577–3584 (`asceticVow`, `auctoritas`); `src/game/saveSystem.ts` 1336–1339; `src/game/strategyEngine.ts` 4633–4635 (`reconcileAsceticVow` in `advanceGlobalCycle`).
- **Gates and UI:** `src/components/HouseholdHubPanel.tsx` 60–100, 400–470, 675, 820–900 (observances block at 846–877); `src/components/CodexView.tsx` 12, 120–135, 1095–1115; `src/game/progressionGuide.ts` 60–100, 148–160, 240–320, 600–700, 691–830 (12 objectives at 704–825); `src/game/access.ts` 15–17; `src/game/lifeSimEngine.ts` 40–110, 401–420; `src/game/diplomacyEngine.ts` 572–574 (`aetherCapacity`); `src/game/strategyEngine.ts` 513 (`energyStockpile: 60`).
- **Adjacent identity surfaces:** `src/components/ImperatorDispositionPanel.tsx` 1–120 (three throne moods: Benevolent Reformer / Pragmatic Autocrat / Sadistic Tyrant); `src/components/PolityView.tsx` 1899; `src/game/arenaCallings.ts` 1–70, 700–725 (eight Callings of the Ludus, standing 0–100, one trade + one spectacle per cycle, gate `polity_arena` at `:706`); `src/components/ArenaCallingsPanel.tsx`; `src/game/officePractices.ts` 1–40.
- **Docs read:** `docs/gamedev-team/wave-87/11-player-kinds.md` (full), `wave-87/00-synthesis.md` 34, 88–105, `wave-89/00-report.md` 147–157, `docs/gamedev-team/wave-91/00-wave-plan.md`, `docs/gameplay-complete-guide.md:475` (observance paragraph).
- **Greps that shaped the read:** `grep -rln "playerKind|PlayerKind|player_kind" src docs` → only the wave-87 report (0 source hits); `grep -rni "auctoritas" src` → `asceticEngine.ts`, `saveSystem.ts`, `types.ts`, `HouseholdHubPanel.tsx`, `CodexView.tsx` only, no economy/consumer; `grep -n "ascetic" src/game/progressionGuide.ts` → 0; `grep -rn "brand" src/game/aiContext.ts src/game/audienceEngine.ts` → 0; `grep -rni "declaredAmbition|playerAmbition|oath" src/game/types.ts` → 0; `grep -rni "reignStyle|reign style" src` → 0; `grep -rn "ascetic-observances" src --include="*.test.ts"` → 0.
- **Not run:** `npm test`, `npm run lint`, `npm run build`, E2E, Chrome, Blender, live LLM. All claims below are static reads of the bytes above.

**Commands actually run (read-only):**

```sh
git rev-parse HEAD                                   # 3817920…
git status --short                                   # M README.md + M .agents/…/SKILL.md + M scripts/gamedev-wave.mjs
                                                     # + M src/game/gamedevWaveGate.test.ts + ?? wave-91/ (other seats)
git log --oneline ba28d8e..HEAD                      # 3817920, 02583c5, 1bf9ab5, d20d073
ls src/game/playerKinds.ts                           # absent
grep -rln "playerKind\|PlayerKind\|player_kind" src  # 0 files
grep -rni "auctoritas" src --include="*.ts*"         # engine, save, types, hub, Codex only
grep -n "ascetic" src/game/progressionGuide.ts       # 0
grep -rn "brand" src/game/aiContext.ts src/game/audienceEngine.ts   # 0
grep -rn "ascetic-observances" src --include="*.test.ts"            # 0
awk 'NR>=691 && NR<=870 && /id: \x27/' src/game/progressionGuide.ts # 12 objective ids
wc -l docs/gamedev-team/wave-91/11-player-kinds.md
```

### Wave-87 items: status at HEAD 3817920

| Wave-87 item | Status | Evidence |
| :--- | :---: | :--- |
| PK-01 Ascetic Observances | **Implemented (Wave 89)** but gated | `asceticEngine.ts`; `HouseholdHubPanel.tsx:846-877`; PK-11-01/02/03 above |
| PK-02 "the high" | **Implemented (Wave 90)** | `viceEngine.ts:478-502`, `PLAYER_DOSE_HIGH_ENERGY` `:64-68` |
| PK-03 reign-style label | Open | `CodexView.tsx:129`; `ImperatorDispositionPanel.tsx:35` is the throne, not the player |
| PK-04 dark-arts Hegemon objective | Open | 12 objectives, `progressionGuide.ts:704-825`; gates `:302-315` |
| PK-05 brand echo in AI/audience | Open | `aiContext.ts`, `audienceEngine.ts` grep → 0 |
| PK-06 declared ambition / oath | Open | `types.ts` grep → 0 |

### Overlap guard

- Mädchen onboarding / disabled mission CTA → seat 02; only cited here where a guide cue misdirects a player-kind.
- Fatality/humiliation animation and audio → seats 06/07/09; crowd satisfaction → seat 17.
- Substance chemistry, addiction numbers, withdrawal → seat 13; here only the dose's *payoff as a kind's verb* is judged.
- Crime prices, fiscus, rations → seats 12/16; propaganda/Zersetzung mechanics → seats 14/15.
- Arena Callings are noted as an adjacent identity lane, not audited (not one of the seven dispositions).

## Findings

Sev: P0 crash/data-loss/exploit · P1 breaks the primary loop · P2 real but recoverable or identity/legibility debt. `KEEP` rows are strengths, not gaps.

| ID | Sev | Evidence `file:line` | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| KEEP-11-01 | — | `src/game/tortureEngine.ts`, `propagandaEngine.ts`, `eugenicsEngine.ts`, `operativeEngine.ts` (no diff in `ba28d8e..HEAD`) | **Sadist / Machiavellian / Eugenicist stand as in Wave 87.** Dark-triad verb breadth is intact; no new gate or regression found in these engines. | Protect. |
| KEEP-11-02 | — | `viceEngine.ts:64-68`, `:478-502`; `diplomacyEngine.ts:572-574` | **"The high" is real and honest.** First dose per cycle only (`:483`, `:486`), capped by `aetherCapacity − energyStockpile`; soma 4 / nectar 8 / dust 14 Aether against a 300–500 tank. Costs unchanged: −2 ethics, +8 habit, withdrawal crash (`:490-498`). No repeat-dose farm. Magnitude is modest but the trade is now a choice. | Protect; magnitude is a seat-13/16 calibration question. |
| KEEP-11-03 | — | `asceticEngine.ts:71-129`, `:134-207`; `asceticEngine.test.ts` (9 tests); `saveSystem.ts:1336-1339`; `strategyEngine.ts:4633-4635` | **Ascetic engine quality is good:** pure, refusals return the same campaign reference, old saves normalise, streak breaks on a skipped cycle in `advanceGlobalCycle`, and the doc paragraph exists (`gameplay-complete-guide.md:475`). | Protect. |
| KEEP-11-04 | — | `arenaCallings.ts:1-10`, `:25-34`, `:706`; `ArenaCallingsPanel.tsx` | **Eight "Callings of the Ludus" are a second identity lane** (Breeder … Libitinarius), each with a trade and a spectacle per cycle, standing 0–100 raising rank and payout. Gated to Magistrate+ (`polity_arena`) with the reason shown, not silently hidden. | Keep; do not merge into player-kinds. |
| PK-11-01 | **P1** | `HouseholdHubPanel.tsx:92-94` (`showViceSection = canAccessStageFeature('vice_economy') \|\| canUseOffice('chemist')`), `:675` (`hubTab === 'vice' && showViceSection`), `:846-877` (block inside); `progressionGuide.ts:151-157`, `:298-300`, `:310-315`; `access.ts:15-17` | **The ascetic's only verb is behind the Hegemon door.** Repro: pick Ascetic Jurist at creation (`lifeSimEngine.ts:64-70`), reach Domus (stage 4) and open Household Hub → only Affairs (and maybe Tavern) tabs; `vice` does not exist until Hegemon or until you already hold Chemist/Imperator. `ascetic-observances` has **no test asserting it mounts** (grep in `*.test.*` → 0); `asceticEngine.test.ts` tests the pure engine only. A Domus player is also told by the stage-4 objective copy (`progressionGuide.ts:632-634`) to open a Vice & Labs tab that is not rendered. | W2-PK-91-01: render the Observances block in the always-present Domus Hub section (`stageUnlocked`), not inside the Vice tab; add a pure `canKeepAsceticObservance` gate test; fix the stage-4 guide copy. |
| PK-11-02 | **P1** | `asceticEngine.ts:12-13` (comment), `:27-49` (vows), `:116-117`, `:190-196`; `HouseholdHubPanel.tsx:850`; `CodexView.tsx:1109` | **Auctoritas is a dead meter and the free vow dominates.** The title reads `asceticStreak`, the stipend fires on `streak === 3`; `auctoritas` has no consumer beyond two displays (grep above) — the header comment's claim that it feeds the label and reward is false. Three Empty Cups (0 DA in, only the foregone 4–14 Aether high of `viceEngine.ts:64-68`) pay the same 25 DA + 2 ethics as three Alms (90 DA in, net −65 DA). After streak 3 no further reward exists (`streak === 3` only), so the loop becomes label maintenance. | W2-PK-91-01: make Auctoritas buy a continuing payoff and require at least one coin-costing vow in the 3-cycle chain for the stipend (Empty Cups alone keep the label, pay 0 DA). |
| PK-11-03 | P2 | `asceticEngine.ts:109-117`, `:195`; `CodexView.tsx:1101-1110`; `types.ts:3577-3584`; `saveSystem.ts:1336-1339` | **"Ascetic" is revocable and invisible until earned.** `asceticStreak` returns 0 when `lastCycle < cycle − 1`; `asceticTitle` therefore empties, and `CodexView.tsx:1105` removes the whole `codex-ascetic-title` line (label, streak and Auctoritas). One skipped cycle silently erases the record of a stipend the player already earned; the message at `:195` reads as permanent. A player with `total > 0` but streak 0–2 sees no ascetic line anywhere in the Codex. | In the W2 task: render the Codex ascetic block whenever `asceticVow.total > 0` (show "Observances kept: N · streak 0 · Auctoritas X"), and either persist an earned title or state plainly that the label lapses with the streak. |
| PK-11-04 | P2 | `CodexView.tsx:129`; `audienceEngine.ts:177`; `ImperatorDispositionPanel.tsx:17-48` (`:35`); `PolityView.tsx:1899`; `progressionGuide.ts:302-315`, `:704-825`; `aiContext.ts` / `types.ts` greps | **Three identity debts from Wave 87 are still open (PK-03/04/05/06).** The player's title is still `getMoralAlignmentInfo(campaign.ethicalScore)` — one axis; the only "Sadistic Tyrant" string labels the *throne's* mood, i.e. the Imperator's reaction to you. The 12 campaign objectives contain none of torture / eugenics / Zersetzung / vice; all four gates still require Hegemon. Brands do not reach `aiContext.ts` or `audienceEngine.ts`; there is no declared ambition/oath field. | Runner-up (below): add a dark-arts Hegemon objective, or a reign-style label from ethics × tyranny. |

### What changed since Wave 87 (so the synthesis does not re-open closed items)

- **Closed on paper:** W2-PK-01 Ascetic Observances (`asceticEngine.ts`; `asceticVow`/`auctoritas` in `types.ts:3577-3584`; normaliser `saveSystem.ts:1336-1339`; reconcile `strategyEngine.ts:4633-4635`; hub block `HouseholdHubPanel.tsx:846-877`; Codex `CodexView.tsx:1101-1110`; doc `gameplay-complete-guide.md:475`). **Closed in fact:** W2-PK-02 the high (`viceEngine.ts:478-502`).
- **Still open:** PK-03 reign-style label, PK-04 dark-arts objective, PK-05 brand echo into AI/audience, PK-06 declared ambition. Wave 89 funded only PK-01; PK-02 appears under a "Wave 90" comment in the same HEAD commit.
- **New caveat created by the fix:** the observances block was placed inside the Vice & Labs tab, inheriting its Hegemon gate (PK-11-01) — the wave-87 design did not ask for that placement; its own acceptance only said "inside the existing HouseholdHubPanel tab".
- **No longer a "kind" candidate:** `ImperatorDispositionPanel` is the Imperator's temperament toward the player (mood from `imperatorWickedness`, −100…+100), not a selectable player disposition; it must not be counted as closing PK-03.

### Kind-by-kind read after the changes (the breadth question)

**Sadist — supported (KEEP-11-01).** Unchanged: 10 graded torture techniques, an example-making verb, a once-per-cycle graded act, arena humiliation; cost is ethics, tyranny, shadow and atrocity debt; brands read back by crowd systems. No regression found in this wave's diff.

**Vice / crime addict — finally an honest trade, still late (KEEP-11-02, PK-11-04).** Loop: reach Hegemon (`blockedViceAction`, `viceEngine.ts:17-20`) → take a dose → first dose of the cycle adds 4–14 Aether on top of −2 ethics, +8 habit and the later withdrawal cost. The high arrives in the same message as before (`viceEngine.ts:503-508` now names the Aether only when `doseHigh > 0`). At a 300–500 Aether cap + 60 starting stockpile, the number is real but easy to miss; the story "the edges soften" still carries most of the felt payoff. Call: the hole in the loop is closed; its stage-5 gate now matches torture/eugenics/Zersetzung.

**Tyrant — mechanics supported, naming debt (PK-11-04).** Dozens of imperial dictates, terror doctrine at tyranny ≥ 25, fear read at 0.25 weight, heir misrule. The displayed title is still the one-axis ethics value (`CodexView.tsx:129`), and the only tyrant label in the UI belongs to the Imperator's mood panel.

**Machiavellian — supported (KEEP-11-01).** Public propaganda and covert Zersetzung menus plus autonomous operative orders are untouched; no new gate.

**Eugenicist — supported (KEEP-11-01).** Trait standard, design, terminate/enslave, experiment, plus the five doctrinal office practices (`officePractices.ts:1-40`) are untouched.

**Ascetic — a loop exists, a kind does not yet (PK-11-01/02/03).** Creation card (`lifeSimEngine.ts:64-70`, +18 ethics, intellect 4, resilience 1, jurisprudence 4). After creation: the loop's three vows and the Codex label work when reached, and the engine itself is cleanly tested. But stages 1–4 cannot see the buttons, Auctoritas is not a currency, the free vow pays best, and the label vanishes on a lapse. Call: better than "no loop at all", not yet a viable playstyle.

**Role-player — authored content, no claimed identity (PK-11-04).** Civic duty choices for seven roles, five audiences and a house name remain; no oath/ambition field exists to bind them to the person the player means to be.

### Negative evidence (what would have changed the verdict)

- A `canAccessStageFeature` case that exposes `vice_economy` before Hegemon, or a second render site for `ascetic-observances` — none found (grep for `observance` in `src` hits only engine, hub, save, types, strategy).
- Any consumer of `auctoritas` other than display — none found.
- Any reward condition other than `streak === 3` — none found in `asceticEngine.ts`.
- A `brand` or `ambition`/`oath` consumer in `aiContext.ts`, `audienceEngine.ts`, or `types.ts` — none found.
- A stage-4-safe Vice & Labs entry inside `HouseholdHubPanel` — omitted at `:92-94`; `canUseOffice('chemist')` requires holding the office (`access.ts:15-17`).
- A test mounting `ascetic-observances` at any stage — none found.

## Wave-2 task

### W2-PK-91-01 — Open the ascetic's door at Domus and make Auctoritas pay

- **Goal:** a player who chose Ascetic Jurist can keep a vow from the Domus Hub (stage 4) without holding Chemist; the vow costs something the player can feel; and Auctoritas buys a visible continuing payoff so the kind still has a reason to play after the first 3-cycle stipend. The free Vow of the Empty Cup no longer dominates, and a lapsed streak leaves a readable record.
- **Files:** `src/game/asceticEngine.ts`; `src/game/asceticEngine.test.ts`; `src/components/HouseholdHubPanel.tsx`; `src/components/CodexView.tsx`; `src/game/progressionGuide.ts`; `docs/gameplay-complete-guide.md`. (No new file, screen, route or save field is required if the title stays live-derived from streak + total.)
- **Acceptance:**
  - `./node_modules/.bin/tsx --test src/game/asceticEngine.test.ts` passes and asserts:
    1. a new pure `canKeepAsceticObservance(campaign)` returns true for a Domus-stage campaign with no office and false before `domus_household`; the hub source renders `<div data-testid="ascetic-observances">` outside the `hubTab === 'vice'` / `showViceSection` conditional (source-text assertion, like `simpleTournamentUi.test.ts:76`);
    2. three consecutive Vow of the Empty Cup observances with no dose pay the label but **no** denarii, while a 3-cycle chain containing at least one coin-costing vow pays the stipend;
    3. Auctoritas reaches a named tier (`ASCETIC_BENEDICTION_AUCTORITAS = 40`) that (a) adds to the stipend — `25 + floor(auctoritas / 5)`, capped at 50 DA — and (b) is paid every time the streak reaches a multiple of 3 (3, 6, 9 …), not only at 3;
    4. the Codex block renders whenever `asceticVow.total > 0`, including the lapsed case `streak 0`, and `codex-ascetic-title` still appears only while `asceticTitle` is non-empty;
    5. `getCampaignObjectives` at stage Domus no longer contains the string `Vice & Labs` in an objective detail it cannot open (`progressionGuide.ts:632-634`).
  - `./node_modules/.bin/tsx --test src/game/saveSystem.test.ts` passes unchanged (no save-shape change).
  - `npm run lint` passes.
  - `grep -n "ascetic-observances" src/components/HouseholdHubPanel.tsx` shows the block outside the `hubTab === 'vice'` conditional; `grep -rni "auctoritas" src/game/asceticEngine.ts` shows a read path in the stipend/tier helper, not only a display.
- **Out of scope:** no new screen, tab, route or dashboard; no change to substance counts, prices, ethics, habit or withdrawal numbers; no trait rebalance; no LLM; no edits to arena, Mädchen, torture, eugenics, propaganda or Zersetzung systems; no new persistent currency or save field beyond what the existing `asceticVow`/`auctoritas` fields hold.
- **Runner-up:** **PK-11-04 / W2-PK-91-02** — add one dark-arts Hegemon+ objective (`prove_the_dark_arts`) to `progressionGuide.ts`'s 12-objective list, linking Vice & Labs, the interrogation theatre and the operative cadre; this is the cheapest remaining legibility fix for the tyrant / Machiavellian / vice kinds and the residual of Wave 74's PK-02.

### Implementation sequence (suggested)

1. `asceticEngine.ts`: add `canKeepAsceticObservance`, the Auctoritas tier constant, the "at least one coin-costing vow" ledger (a coin-cost flag on the vow state, or derive from the last three kept vow ids) and the multiple-of-3 stipend rule.
2. `HouseholdHubPanel.tsx`: move the Observances block into the always-rendered Domus Hub body (above or below the tab strip, guarded only by `stageUnlocked`); leave Vice & Labs untouched.
3. `CodexView.tsx`: widen the ascetic line to `total > 0` and show the lapsed state.
4. `progressionGuide.ts`: replace the stage-4 sentence that points at a hidden tab with a Domus-Hub-accurate instruction.
5. Tests as listed → `npm run lint` → the two focused test files; then update `gameplay-complete-guide.md:475`.

### Acceptance walkthrough (manual check after the W2 lands)

1. New campaign → choose **Ascetic Jurist** → play to Domus without holding Chemist.
2. Open Polity → House & Lineage → Domus Hub: the "Ascetic Observances" block is visible **without** switching to Vice & Labs; all three vow buttons render with `title` reasons for refusals.
3. Keep **Vow of the Empty Cup** in three consecutive cycles (never dose): at cycle 3 the Codex shows the **Ascetic** title line, the message says the label is earned, and no denarii are paid.
4. Keep a chain containing **Vow of Alms** or **Vigil of the Cold Lamp**: the stipend pays `25 + floor(Auctoritas / 5)` (≤ 50) DA and +2 ethics, and pays again at streak 6.
5. Skip one cycle: the Codex still shows `Observances kept: 3 · streak 0 · Auctoritas …`; the title line is gone; the next 3-cycle chain can pay again.
6. At stage 4 the guide objective no longer tells the player to open a tab that is not rendered.

## Confidence

- **High:** the gate chain for the ascetic block (`showViceSection` → `canAccessStageFeature('vice_economy')` → Hegemon) and the placement inside `hubTab === 'vice'`; that `auctoritas` has no mechanical consumer and the title/stipend read streak; the three vow numbers and the identical reward regardless of vow; the count of 12 objectives with no dark verb; the absence of brand/ambition consumers; the new dose-high code path and its 4/8/14 values.
- **Medium:** the judgement that the remaining five kinds are still "supported" after this wave — read from engines and a scoped diff only, not played; that the `polity_arena` gate makes the Callings panel reachable at Magistrate+ rather than only visible there (panel mount not exercised); the "feel" of a 4–14 Aether high.
- **Low:** whether an LLM audience reflects any kind identity in practice (no call made).
- **Unverified:**
  - no `npm test`, `npm run lint`, `npm run build`, E2E, Chrome, Blender or LLM call was run by this seat;
  - no runtime repro of PK-11-01's "open Household Hub at Domus" sequence — inferred from the render condition at `HouseholdHubPanel.tsx:675` and the gate table, not from a browser;
  - `Chemist` office availability at stage 4 was not traced (the second branch of `showViceSection`); if a Domus player can hold Chemist, the block would be reachable for that one office only — PK-11-01 stands for everyone else;
  - the exact Aether accrual per cycle was not read, so "modest" is a comparison against the 300–500 capacity and 60 starting stock only;
  - the 9-test count for `asceticEngine.test.ts` is from `grep "test("`, not a test run;
  - no exhaustive audit of every `ethicalScore`/`tyranny` consumer was made; only the label function and its two call sites were checked.
- Only file written is this report. No app/tests/git changes.
