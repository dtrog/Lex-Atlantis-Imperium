# Wave 19 — Player Kinds Review

**Seat 11 · Player Kinds · Wave 19 read-only review (task-70) · 2026-12-22.**
Question: does each kind of player — sadist, vice/crime addict, tyrant, Machiavellian, eugenicist, ascetic/stoic,
role-player/world-builder — have a distinct supported verb loop, real trade-offs and an identity that answers back?
This seat read code, tests, docs and two screenshots; no Chrome, E2E, `npm test`, `npm run lint` or `wave:check` was run.
Where a claim here overlaps seat 03 (PSY-xx, rite receipts/agency) or seats 12–15, it is named and not re-argued.

## Verdict

**Conditional pass on dark content; fail on the player-as-vice-addict and on an identity that pays.**

The build now contains real playstyle machinery. Three in-world Dark Rites exist with clamp-true previews
(`src/game/worldRites.ts:1-25`, `:439-822`); the vice economy is closed (a buy→sell round trip is always a loss,
`src/game/viceEngine.ts:275-280`), produces stock only through staffed labs, and escalates heat into suspicion
(`:223-231`); tyranny has teeth that reach the Imperial charge docket, the court psychiatrist and the heir's loyalty
(`src/game/strategyEngine.ts:1357-1359`, `:4424-4428`; `src/game/operativeEngine.ts:201-216`); and there is an explicit
moral-title ladder plus ethics-gated offices (`src/game/lifeSimEngine.ts:388-431`; `src/game/authorityLifeEngine.ts:270-290`).

But a player cannot take a single dose, get hooked, withdraw or be treated: `playerAddiction` is written four times
and read nowhere, and the only calls to `consumeSubstance` in the UI target spouse/heir/slave (PK-01). Every heavy dark
verb opens at **Stage 5 (Hegemon)** and no guided step or objective ever names one (PK-02). The civic trust meter that
the quarter is said to "remember" gates nothing (PK-03). So of the seven kinds, the vice/crime addict has no verb at
all, the sadist and Machiavellian wait for Stage 5 and then act with one-click / auto-targeted choices, and the
role-player's identity is a scoreboard. The tyrant and the eugenicist (not re-reviewed here; seat 04 owns doctrine)
have the most complete loop.

| Kind | Loop supported today (evidence) | Blocking gap |
| :--- | :--- | :--- |
| Sadist | Household discipline/brawl + arena (seat 03); 10 torture techniques with infoYield/deterrence/ethicalCost and office gates (`src/game/tortureEngine.ts:35-47`); `makeExample`: dominance +5, opposition −5, nation stability −6, ethics −40 (`:125-154`) | Deep verbs Stage-5 only (PK-02); hub brawl is roll-free and chamber receipts are already PSY-11..14 |
| Vice/crime addict | Closed market, labs, heat→suspicion, bribe (`src/game/viceEngine.ts:223-231`, `:645-660`); household addiction+withdrawal (`:162-200`) | **No self-dose, no self-treatment, habit never read (PK-01)** |
| Tyrant | Tyranny ≥25 → suspicion +10/cycle, §9.2 charge, doctrine→terror, own psychiatrist turns on the household, child misbehaviour +10, exile ending (`src/game/strategyEngine.ts:220-222`, `:1357-1359`, `:2436-2438`, `:4424-4428`) | Fear is computed but never displayed as a meter (PK-07); gated behind Stage 5 (PK-02) |
| Machiavellian | 9 operative archetypes, auto-running each cycle (`src/game/operativeEngine.ts:29-39`, `:271`); 11 Zersetzung techniques; 8 propaganda techniques | Auto-selected targets, hire once / run forever (PK-04); domestic technique choice is fake (PK-05) |
| Eugenicist | `Magister Generis` office practice (60 DA, 15 energy, `src/game/officePractices.ts:142-149`), splice tiers, Mädchen yard; theatre reviewed by seat 03/04 | Stage-5 gate (PK-02); doctrine not re-reviewed here |
| Ascetic/stoic | `ascetic_jurist` trait (+18 ethics, +4 intellect, +1 resilience, +4 jurisprudence, `src/game/lifeSimEngine.ts:63-70`); moral titles; one rule expressed through benevolent offices and upkeep-bearing mercy | No self-denial verb, no trait feedback after creation (PK-06) |
| Role-player / world-builder | 7 roles, 21 duties, 42 choices, role XP/rank, `civic_life` chronicle; the Broker's Scale and the Nocturne are real 3D landmarks to walk to | Trust is display-only (PK-03); rank III–V are titles; the guided path never offers a dark or role-specific verb (PK-02) |

**Grade:** authored content A− · loop closure C · identity payoff B− · trade-off honesty B.

## Evidence inspected

- **Source read (whole or cited regions):** `src/game/viceEngine.ts` (`SUBSTANCE_META` `:20-24`, spread `:26-28`,
  `initialViceState` `:44-59`, `stepVice` `:65-234`, `buySubstance` `:248-345`, `consumeSubstance` `:347-439`,
  `treatDrugAddiction` `:604-643`, `bribeViceRegulators` `:645-660`), `src/game/tortureEngine.ts` (`:35-47`, `:125-154`),
  `src/game/worldRites.ts` (header `:1-25`, `gutterCutOffer` `:439-589`, `sentenceOffer` `:593-729`,
  `whisperOffer` `:731-822`), `src/game/worldRitesMachine.ts:4`.
- **Source read (cont.):** `src/game/civicRoleEngine.ts` (`:147` rank XP, `:155` trust default, `:172-260` citizen
  duties, `:1094-1140`, `performCivicRoleDuty` `:1251`), `src/components/CivicRolePanel.tsx` (read earlier for the
  trust/rank display), `src/game/progressionGuide.ts` (`:147-183`, `:247-298`, `:307-522`, `:537-676`),
  `src/components/HouseholdHubPanel.tsx` (`:62-85`, `:157-235`, `:259-270`, `:338-530`, `:535-680`),
  `src/game/tavernEngine.ts:186-235`, `src/game/operativeEngine.ts` (`:29-39`, `:57`, `:109-115`, `:134-216`, `:271`),
  `src/components/PolityView.tsx:2339-2420`, `src/game/propagandaEngine.ts` (`:37-46`, `:164-262`),
  `src/game/doctrineStance.ts:16-18`, `src/game/npcSentiment.ts:29-68`, `src/game/imperatorTemperament.ts:1-110`,
  `src/game/lifeSimEngine.ts:63-70`, `:388-431`, `:900-910`, `:2165-2175`, `src/game/authorityLifeEngine.ts:270-290`,
  `src/game/strategyEngine.ts` (`:205-260`, `:1357-1359`, `:2436-2438`, `:4424-4428`, `:4465-4472`),
  `src/components/CodexView.tsx:1068`, `src/components/CouncilView.tsx:515`, `src/App.tsx:2570-2582`,
  `src/game/officePractices.ts:142-149`.
- **Screenshots opened with `read_image`:**
  `docs/screenshots/dark-rites-live.png` (1440×900) — `DARK RITES · THE THREE VERBS`, `APPLIED ENGINE DELTAS ·
  CLAMPED PRICES MARKED`, `THE GUTTER'S CUT` status `READY`, duty `THE WATER ROTA — SELL YOUR TURN TO A WATER BROKER`,
  chips `+6 DA · TRUST −5 · +10 XP`, button `TAKE THE CUT`; below, `CITIZEN`, `ROLE XP · RANK I 0 / 30 XP`,
  `CIVIC TRUST 40/100`, `DUTIES THIS CYCLE 0/3 SEALED`, cards READY/READY/LOCKED; sidebar `THRONE PRAGMATIC`.
  `docs/screenshots/nocturne-live.png` (1440×1260) — `THE NOCTURNE · TAVERN & VICE DOMUS`, labels `THE BROKER'S SCALE`
  / `The Gutter's Cut · Dark Rites`, HUD `DOM 20% · DA 460 · ETH +36 · SP 2`, `41 Interactive 3D Characters &
  Landmarks Active`. These confirm the Rites and the role panel are live surfaces, not only tests.
- **Docs/read scope:** `docs/gamedev-team/REPORT_TEMPLATE.md`, `docs/gamedev-team/wave-19/03-player-psychology-personas.md`
  (199 lines; PSY-09..18 read so as not to duplicate), `docs/civic-life-and-quarter.md:15`, `:43`, `:53`, `:60`
  ("it is **not** a gate on any duty … ranks III–V are standing and display"), `.agents/skills/lex-gamedev-team/SKILL.md`.
- **Tests read, not run:** `src/game/viceEngine.test.ts` (19 `test(` occurrences: temperament `:47`, lab/sell `:57`,
  family dose `:80`, money-printer closed `:212`, `:255`, ethics `:266`), `src/game/worldRites.test.ts`,
  `src/game/worldRitesMachine.test.ts`, `src/game/tavernEngine.test.ts:95` (`serveDrink(priced.state, 'player')`).
- **Commands run (read-only):** `grep -rn 'playerAddiction' src` → writers `src/game/viceEngine.ts:56, 129, 395, 615`,
  type `src/game/types.ts:2943`, save `src/game/saveSystem.ts:824`; zero readers, zero TSX hits. `grep -rn
  'consumeSubstance' src --include=*.tsx` → only `src/components/HouseholdHubPanel.tsx:158, 175`, with `requestDose`
  typed `target: 'spouse' | 'heir' | 'slave'` (`:157`). `grep -rln 'civicRoleTrust' src` → engine, tests, panel,
  `aiContext.ts:64`, `worldRites.ts:314-319` (preview diff) only. `wc -l` on `worldRites*` (822 + 218 lines).

## Findings

| ID | P0/P1/P2 | Evidence (`file:line` / measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| PK-01 | **P1** | The engine can make the player an addict: `consumeSubstance(..., 'player')` adds +8 `playerAddiction`, −2 ethics (`src/game/viceEngine.ts:391-400`); `treatDrugAddiction(..., 'player')` −35 for 150 DA (`:604-617`). The UI cannot: `requestDose` only accepts `'spouse' \| 'heir' \| 'slave'` (`src/components/HouseholdHubPanel.tsx:157`, buttons `:224-230`); Treat exists only for spouse/heir (`:552-555`). `playerAddiction` is written at `src/game/viceEngine.ts:56, 129, 395, 615`, typed `src/game/types.ts:2943`, saved `src/game/saveSystem.ts:824` — and **never read** (grep: no reader, no TSX). Withdrawal drift is given to spouse/heirs/slaves only (`src/game/viceEngine.ts:162-165`, `:174-200`); the player-owned comfort district adds +1 habit/cycle (`:129`) that nothing consumes. The tavern has the same shape: `serveDrink(campaign, 'player')` gives −1 ethics and a "You drink alone behind the bar" line (`src/game/tavernEngine.ts:221-224`) but the panel only resolves spouse/heir/slave (`src/components/HouseholdHubPanel.tsx:513-519`). | A "vice/crime addict" player is asked to *sell* drugs to a household but can never *take* one, never feel craving, never withdraw, never be treated, never see a habit number. The one real habit they can get is an invisible +1/cycle from owning a comfort district. Repro from code: open the Domus Hub → Vice section (needs Stage 5 or the Chemist office, PK-02); the only actions are Buy 5 / Sell 5 / Build Lab / Bribe Regulators / Dose spouse·heir·slave / Treat Spouse·Heir. The engine code for the player path (`:391-400`) and its description ("The edges of the world soften.") sit unreachable. This is a playstyle with an economy and no body. | Add a "Take <Label>" control for the player in the Vice tab (reuse `requestDose`'s existing `diffConsequences` confirm, extend target to `'player'`), a "Treat Your Own Addiction (150 DA)" button using `treatDrugAddiction(campaign, 'player')`, and a visible `Your habit N/100` readout. Make `stepVice` *read* `playerAddiction`: run it through the same `stepAddiction` drift as the spouse and apply one explicit, clamped consequence (e.g. energy −round(playerAddiction/20) per cycle while withdrawal > 0). No new state needed. Tests in `src/game/viceEngine.test.ts`; one focused hub E2E. |
| PK-02 | **P1** | Every high-power dark verb is gated at Stage 5: `canAccessStageFeature` returns `rank >= STAGE_ORDER.hegemon` for `vice_economy`, `zersetzung`, `torture`, `eugenics`, `slave_economy`, `shadow_ops`, `asylum`, `news_wire` (`src/game/progressionGuide.ts:264-298`). Hegemon = highest held office rank ≥ 4, or dominance ≥ 45, or Imperator/Custos Umbrae/Speculator (`:150-166`, against `OFFICE_RANK` `:86-112`). `HouseholdHubPanel` returns `null` until domus or a spouse/heir (`src/components/HouseholdHubPanel.tsx:83-85`) and hides the vice tab unless `vice_economy` or the Chemist office (`:73-75`). The Operative Cadre renders only at `stage === 'hegemon'` (`src/components/PolityView.tsx:2340`). Neither the guided steps (`src/game/progressionGuide.ts:307-522`, incl. Stage 4 `:491-495` whose only dark-adjacent words are "dose a household member, or discipline the house") nor the 11 objectives (`:537-676`, vetting, civic duty, arena, Imperator demand, dynasty, research, power plant, monstrum, wunderwaffe, skills, council) names a dark verb. The citizen-level dark content that *does* exist: the Gutter's Cut (first ready predatory civic choice, `src/game/worldRites.ts:439-589`; `+6 DA / −5 trust / +10 XP` vs honest `+16 XP / +6 trust / +1 ethics`, `src/game/civicRoleEngine.ts:190-215`) and the duty panel's selfish choices. The Sentence needs the Executioner office; the Whisper needs the Zersetzung gate (`src/game/worldRites.ts:613-622`, `:738-744`). | For stages 1–4 — from the Trial to the first rank-4 office or 45 % dominance — a would-be sadist, tyrant, vice addict or Machiavellian gets one small skim per duty (a few DA for a few XP and a trust point that gates nothing) plus arena humiliations. Vice, torture, Zersetzung, eugenics, slaves, the tavern and the Cadre all answer "not yet", and the one guide that could point at the Broker's Scale never does. Repro from code: fresh post-Trial citizen with no spouse/heir → `HouseholdHubPanel` is `null`; the in-world Rite list shows the Cut as `READY` but the Sentence says `office` and the Whisper says `stage` (`worldRites.ts:613-622`, `:738-744`). Once Hegemon, nothing in the guided path ever changes to mention them. The dark half of the game is walk-find-only until Stage 5, then unguided. | Signpost, don't ungate (except PK-01's tavern/self-dose, which belongs at Domus): (a) one optional objective "The Broker's Scale" once the Trial is passed, satisfied by taking any Gutter's Cut / selfish duty choice; (b) at Stage 5 one guided step "Open the Cadre / the Vice tab" pointing at `polity` → offices / lineage; (c) surface the Sentence and Whisper lock reasons in the world panel as "requires the Executioner's office" / "opens at Hegemon" (the panel already has statuses). Keep the stage gate for the heavy verbs. |
| PK-03 | **P1** | Civic trust is a dead meter: `performCivicRoleDuty` writes `trustByRole` (`src/game/civicRoleEngine.ts:1251`; clamp `:1040-1046`), default 40 (`:155`), authored range −8…+8 (`docs/civic-life-and-quarter.md:53`). Readers of `trustByRole`/`civicRoleTrust` across `src`: the engine/tests, the panel display (`src/components/CivicRolePanel.tsx`), `src/game/aiContext.ts:64` (prompt text), and `src/game/worldRites.ts:314-319` (measures the applied delta for preview only). No rule, reward, lock or NPC reads it; the guide says so: "in this pass it is **not** a gate on any duty. The only rank gate is Post III at rank II; ranks III–V are standing and display" (`docs/civic-life-and-quarter.md:60`). Rank thresholds `0/30/70/120/180` (`src/game/civicRoleEngine.ts:147`) → Post III is unlocked at 30 XP; 70/120/180 buy titles only. | For the role-player/world-builder this is the central meter — `CIVIC TRUST 40/100` under the role name (`dark-rites-live.png`) — and the quarter forgets it the moment the number moves. It also makes the early dark trade-off cheaper than authored: selling your water turn costs 6 XP and "trust −5", but trust has no price (`src/game/civicRoleEngine.ts:190-215`). After the first 30 XP a diligent citizen has no mechanical reason to keep the trust up except the generous choice's lower DA/XP. Repro: raise or tank trust on any role; no duty availability, choice cost, dialogue or outcome changes (`grep civicRoleTrust`). | Give trust exactly one consumer per role at a threshold, using the existing duty engine: e.g. trust ≥ 60 adds one extra choice to the Post III duty or waives its coin cost, and trust ≤ 20 posts a colder `reason` in the duty dossier — authored in `civicRoleEngine.ts`, shown by the panel, unit-tested in `civicRoleEngine.test.ts`. Or, if trust is meant to stay flavour, rename it (`STANDING, no effect`) and drop the "the quarter remembers" promise. Do not add a new panel. |
| PK-04 | **P2** | Operatives choose their own targets. `firstNonAlliedNation` / `firstNonSubjugatedNation` / `firstRivalFaction` (`src/game/operativeEngine.ts:109-115`) feed every role case (`:134-216`); `stepOperatives` (`:271`) runs the whole cadre every cycle, free after the one-time 180–280 DA hire (`:29-39`). The only UI is spawn / dismiss and a readiness label (`src/components/PolityView.tsx:2340-2420`). | The Machiavellian's "who do I break, and why now?" is answered by array order. Repro: spawn a saboteur or a zersetzer — next cycle it has already struck whichever nation/rival is first; the player cannot redirect, pause or set the target, and the same operative runs forever at no further cost. A spy_handler prints DA and shadow each cycle without a decision. | Store an optional `targetId` on `Operative` (old saves default to the current "first" behaviour), render a target picker in the Cadre row (nations, rival factions, prisoners), have `runOperative` obey it and report `Idle — target gone` when invalid. Unit-test target selection, invalid target, and fallback. No UI beyond the existing Cadre block. |
| PK-05 | **P2** | Domestic propaganda ignores the technique: every one of the 8 techniques (60–170 DA, `src/game/propagandaEngine.ts:37-46`) adds the same `dominance +3` and `stateControl +4` in the `atlantis` branch (`:220-225`); only black/deepfake add `shadow +5`, `tyranny +3` afterwards (`:233-241`). Nation/rival branches do vary (`:186-219`). | For a domestic tyrant/Machiavellian the "arsenal" collapses to one button: 60 DA White Propaganda gives exactly the result of 170 DA Memetic Warfare. Repro (pure call): `spreadPropaganda(c, 'atlantis', 'atlantis', 'white_propaganda')` vs `'memetic_warfare'` → identical campaign deltas except the 170 vs 60 DA debit (and no shadow/tyranny stain for white). Paying more is never a choice. | Band the domestic effect by technique kind (e.g. stateControl +2/+3/+4/+5 by kind tier, or let subversion/memetic also move a belief the city reads), so price buys effect. Belief-modelling is seat 15's; this finding is only the player-choice surface. Add a table test asserting domestic effect varies by kind. |
| PK-06 | **P2** | The only "ascetic" in the build is a creation trait: `ascetic_jurist` gives ethicalShift +18, intellect +4, resilience +1, jurisprudence +4 (`src/game/lifeSimEngine.ts:63-70`) and is reused as the spouse trait for legal/legifer roles (`:900-910`); it is not shown after character creation and no verb reads it. Grep for frugal/auster/poverty/temperance/abstain/self-denial/teetotal over `src/game` + `src/components` finds only the arena's `vow of the sand` and the Domus "THE VOW" scene copy. What *is* real: the virtue ladder `getMoralAlignmentInfo` (Pure Good Paragon ≥65 … Pragmatic 0–24 … Pure Evil Tyrant ≤−65, `src/game/lifeSimEngine.ts:388-431`), ethics-gated offices (Executioner/Torturer need ethics ≤ −15; Diplomat/Psychiatrist need ≥ 15, `src/game/authorityLifeEngine.ts:270-290`), and costly mercy (`emancipateSlaves` adds a 10 DA/cycle-per-freed-slave `maint_integration` upkeep, `src/game/benevolenceEngine.ts`). | An ascetic/stoic player has a rules-of-life (take the generous choice, pay the upkeep, keep ETH high) and a title, but nothing in the game says "ascetic" back: no vow, no voluntary poverty, no refusal of luxury/comfort income, no trait readout. `ascetic_jurist` is a one-time stat line at character creation. Repro: take the trait, play 10 cycles generous — the character sheet shows no trait; only ETH and the moral title move. | Low-cost: show the chosen trait(s) and their effects on the character/Codex sheet, and add one Codex entry that states the Stoic path in existing terms (ETH tiers, benevolent offices, upkeep-bearing mercy). Only if the lead wants a new mechanic: a "Vow of Plain Living" toggle that refuses comfort-district/tavern income and adds a small ethical/trust drift. Not a new panel. |
| PK-07 | **P2** | The tyrant's fear meter is computed and then hidden. `computePublicMood` produces trust/fear/resentment (`src/game/npcSentiment.ts:29-68`); its only consumer appends `publicMoodLine(...)` to `markusBriefing` (`src/game/strategyEngine.ts:4465-4472`), and the line is `null` unless `intensity >= 60` or `cycle % 4 === 0` (`src/game/npcSentiment.ts:50-52`). Player tyranny is displayed only in `src/components/CodexView.tsx:1068` and as `Tyranny N` in `src/components/CouncilView.tsx:515`; the always-on HUD (screenshot) shows `DOM · DA · ETH · SP` and the *Imperator's* `THRONE` temperament pill (`src/App.tsx:2570-2582`), not the player's tyranny. Yet tyranny bites: ≥25 → suspicion +10/cycle (`src/game/strategyEngine.ts:4424-4428`), §9.2 Treason charge (`:1357-1359`), doctrine flips to `terror` (`src/game/doctrineStance.ts:16-18`) so the court psychiatrist tortures your own household (`src/game/operativeEngine.ts:201-216`), child misbehaviour +10 (`src/game/strategyEngine.ts:2436-2438`), exile ending at ethicalDebt ≥24 and dominance <85 (`:220-222`), `shadow_syndicate` epilogue at opposition ≤10 and shadow ≥60 (`:232-236`). `stepImperatorTemperament` explicitly does not let player ethics bend the throne (`src/game/imperatorTemperament.ts:5-8`, `:53-56`) — the "sadistic throne opens the dens" condition (`src/game/viceEngine.ts:3-5`) is world state, not something the player's cruelty earns. | The tyrant is the one kind whose signature resource (fear) has no gauge: they see `ETH −40` climb in the HUD, an occasional Markus sentence, and otherwise learn of the suspicion/§9.2 consequence the cycle the docket fills. A player who wanted to rule by fear cannot tell whether fear is 35 or 75, and cannot see why the psychiatrist turned on their own heir (`doctrineStance` ≥ 25, hidden). Repro: push tyranny past 25; nothing on the main screens changes colour until the charge text appears. | Surface the already-computed numbers in the existing alignment block (`src/components/CodexView.tsx:1055-1080`): Trust / Fear / Resentment, and in the same block the rule lines "Tyranny ≥ 25: +10 suspicion per cycle · court doctrine: Terror". Optionally show the current doctrine word next to `Tyranny` in `CouncilView.tsx:515`. No new panel and no new state. |

### What is already strong (keep, do not regress)

- **The Three Dark Verbs are real, in-world and honest.** `src/game/worldRites.ts:1-25` builds every offer from an
  existing engine helper, never mutates the campaign, and quotes the *applied* delta measured by a pure engine call
  (`:497-523`); `dark-rites-live.png` shows the clamp-true panel beside the role dossier. The Gutter's Cut is one click
  (`src/game/worldRitesMachine.ts:4`), the Sentence and the Whisper are two-step with a consequence comparator.
- **The vice market is closed and consequential.** A buy→sell round trip is always a loss (`src/game/viceEngine.ts:275-280`,
  `:311-320`; tests `src/game/viceEngine.test.ts:212`, `:255`, `:266`); stock comes only from labs (`:136-160`) that
  need 600 DA + 3 Prom + 2 Aether and a Chemist/Imperator (`src/components/HouseholdHubPanel.tsx:120-122`, `:546`);
  workers become addicted and lose health (`src/game/viceEngine.ts:189-217`); heat ≥ 70 raises suspicion and draws a raid
  (`:223-231`); the 200 DA bribe cools 25 heat (`:645-660`); the comfort district both pays and stains (`:124-133`, `:222`).
- **The tyrant's consequences are a real web, not a label.** Suspicion, charges, doctrine, the flipped psychiatrist, the
  heir who refuses a mission when `tyranny > symbiosis + 15` and their affinity is under 70
  (`src/game/lifeSimEngine.ts:2165-2175`), misbehaviour, and two endings — all read `tyranny`/`ethicalScore`.
- **Identity is encoded twice and consistently.** Five moral titles (`src/game/lifeSimEngine.ts:388-431`), ethics-gated
  wicked/benevolent offices (`src/game/authorityLifeEngine.ts:270-290`), plus the in-world deed brands (seat 03).
- **The civic role loop has real authored trade-offs.** 21 duties × 2 choices where the generous line pays coin and the
  selfish line takes coin for less XP and trust (`src/game/civicRoleEngine.ts:190-215`; the panel shows exact chips —
  `+6 DA · TRUST −5 · +10 XP` in `dark-rites-live.png`).
- **The walkable quarter gives the dark verbs a body.** The Broker's Scale, the Carnifex's Dais and the Nocturne are
  landmarks you walk to and click (`docs/screenshots/nocturne-live.png`), not menu rows; the Emperor's `THRONE` pill
  lets the player read the wider weather (`src/App.tsx:2570-2582`).

## Wave-2 task

### W2-KINDS-01 — The player's own habit: take, crave, withdraw, treat

- **Goal:** make the vice/crime-addict player kind actually playable in one closed loop — the player can take
  Soma/Nectar/Dust from the Vice tab, `playerAddiction` is read by `stepVice` and produces an explicit clamped
  consequence, the habit is visible, and the player can be treated (150 DA, −35) with the engine calls that already
  exist. No new system: reach the four unreachable pieces of `viceEngine.ts` (`consumeSubstance('player')`,
  `treatDrugAddiction('player')`, `playerAddiction`, `stepAddiction`'s withdrawal rule) and give them a face.
- **Files (only these):**
  - `src/game/viceEngine.ts` — in `stepVice`, run `playerAddiction` through the same drift as the spouse (withdrawal +3
    when addicted and `dealers <= 0`, −1 when supply exists, −2 when clean — `:162-165`) and apply one explicit,
    clamped cost (proposal: `energy − round(playerAddiction / 20)` while withdrawal ≥ 20); clean players unchanged.
    Keep the heat/raid/bribery/production paths untouched.
  - `src/components/HouseholdHubPanel.tsx` — extend `requestDose` (`:157`) to accept `'player'`, add one "Take
    <Label>" control per substance row using the existing confirm + `diffConsequences` preview, a
    `Treat Your Own Addiction (150 DA)` button (`treatDrugAddiction(current, 'player')`), and a `Your habit N/100`
    readout beside the heat/dealers line (`:539`). Locked gate behaviour stays exactly as it is.
  - `src/game/viceEngine.test.ts` — unit tests for the new read.
  - One focused E2E only (extend `tests/e2e/domus-ceremonies.mjs`, which reaches `household-hub-panel`, or add
    `tests/e2e/player-vice.mjs` on a seeded save) + `docs/screenshots/player-vice-live.png`.
- **Acceptance:**
  1. `consumeSubstance(c, 'soma', 'player')` takes 1 stock, −2 ethics, `playerAddiction +8`; UI path reaches it and the
     confirm preview equals the applied diff.
  2. `stepVice`: with `playerAddiction > 0` and `dealers === 0`, withdrawal rises and the stated energy (or chosen
     resource) cost is applied and clamped; with dealers > 0 it does not worsen; with `playerAddiction === 0` nothing
     changes; non-finite `playerAddiction` is repaired. Tests in `viceEngine.test.ts` (incl. a 20-cycle drift case).
  3. `treatDrugAddiction(c, 'player')` costs 150 DA and lowers the habit by 35; refused when broke; the button calls
     it and the readout updates.
  4. E2E: Take Soma → habit number rises by 8 → advance a cycle with no dealers → withdrawal line appears and energy
     cost shows → Treat → habit drops by 35. Exit 0.
  5. `./node_modules/.bin/tsx --test src/game/viceEngine.test.ts` exits 0; `npm run lint` clean; the focused E2E exits 0.
  6. If the vice guide text in `DOCUMENTATION.md` / `docs/civic-life-and-quarter.md` lists the Vice controls, add the
     two new rows there (docs are gameplay); otherwise no doc change.
- **Out of scope:** no change to prices, spread, heat, raid, lab, comfort-district or bribery numbers (seat 12's
  ground); no new substance, dose or chemistry (seat 13); no addiction for companions, no player alcoholism loop
  beyond what exists, no new screen or dashboard; no stage-gate change (that is PK-02's signposting task); no change
  to spouse/heir/slave rules.
- **Runner-up / next:** **W2-KINDS-02 — Signpost the dark path** (smaller, UI copy only): one optional objective
  "The Broker's Scale" after the Trial and one Stage-5 guided step naming the Cadre and the Vice tab in
  `src/game/progressionGuide.ts:307-676`, tested in `src/game/progressionGuide.test.ts`; then **W2-KINDS-03 —
  targetable operatives** (PK-04) for the Machiavellian.

## Confidence

- **High:** PK-01 (grep/reader census over `src`, engine vs panel call sites read side by side), PK-03 (all readers of
  `civicRoleTrust` enumerated; guide admits it), PK-04 and PK-05 (pure engine branches read end to end).
- **Medium:** PK-02 — the gating lines are exact, but *how long* stages 1–4 last for a real player was not simulated;
  a fast player may reach a rank-4 office or 45 % dominance sooner than my "most of the game" wording implies.
  PK-06 — the "no ascetic verb" claim rests on a grep plus reading the benevolence/ethics paths, not on a full design
  inventory. PK-07 — display surfaces checked in source plus two screenshots, not by clicking every screen.
- **Low (intentionally not scored):** whether the Stage-5 dark verbs feel strong or hollow in play is seat 03's
  PSY-09..18 territory; eugenics doctrine depth is seat 04's; the vice market and propaganda belief effects are seats
  12/13/15's. Nothing here re-argues those.
- **Unverified (not run):** no `npm test`, `npm run lint`, `npm run build`, Chrome/E2E, Blender or `wave:check`; no live
  play-through, no simulated cycle loop, no save loaded, no hegemon-stage UI opened; only 2 of the screenshots under
  `docs/screenshots/` were opened; `WorldRitesPanel.tsx` (976 lines) and the later `viceEngine`/`tavernEngine` regions
  were only partly read; test files were read, not executed.
- Only file written is this report (`docs/gamedev-team/wave-19/11-player-kinds.md`). No app, test, doc, config or git edits.
