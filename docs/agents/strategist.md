# Strategist — Grand Strategy & Decision Design Audit

> Scope: is *Lex Atlantis: Imperium* a real strategy game? Every claim below is grounded in source read during this audit. Inference is marked **UNVERIFIED**.

**File-note:** `src/game/energyInfrastructure.ts` does not exist. Energy lives in `diplomacyEngine.ts` (`computeEnergyOutput` :507–512, `accrueEnergy` :515–520); infrastructure attacks live in `infrastructureThreats.ts`. The similarly named test `src/game/energyInfrastructure.test.ts` imports from those two files.

---

## Verdict

**No. It is not yet a strategy game — it is a dominance accumulator with ten faucets, no sinks, and no counter-pressure.**

Strategy requires scarcity, irreversibility, and an opponent whose plans can be broken. This engine has one victory meter (`dominance`), it is never spent, it is raised by nearly every button regardless of what the player chose, and nothing can take it away.

The single strongest evidence is an experiment, not an opinion. I ran twelve cycles pressing **nothing** (`createInitialCampaign` → `advanceGlobalCycle` ×12, inline `tsx`):

| Metric | Start | After 12 idle cycles |
| :--- | :--- | :--- |
| Dominance (sole win condition, `strategyEngine.ts:167–172`) | 18 | **86** |
| Dinarii | 460 | **8,062** |
| Opposition | 70 | 87 |
| Ending reached | null | **null** |
| Threat level | 100 critical | 78 critical |

Passive play reaches 86 % of the win condition with no input, no risk, and no decision. The optimal policy is *advance the cycle* — because time is free and the economy is positive-sum.

The three intended failure modes all require the player to opt in:

- companion exile needs `companionEnded && discontent >= 100` (`strategyEngine.ts:153–156`) and `companionEnded` is set only by the player's own `endCompanionship` (`:1908–1919`); `discontent` moves only through player-chosen argue/fight/threaten (`:1849–1852`).
- spouse murder needs the player to have betrayed the spouse (`spouseDynamics.ts:413`).
- `codex_infamiae_exile` requires `ethicalDebt >= 24 **and dominance < 85**` (`strategyEngine.ts:157–159`) — verified: `dominance 90, debt 30 → null`, `dominance 50, debt 30 → codex_infamiae_exile`. The evil loss condition is switched off by the very metric that winning raises.

The blunt Clausewitz/Sun Tzu reading: there is no centre of gravity and no decisive point, because there is no entity whose plans can be disrupted. Rival factions never act (`strategyEngine.ts:3036–3039`), the only hostile action in the engine is a seeded coin flip conditional on hostility the *player* created (`infrastructureThreats.ts:22–62`), and the LLM "adversaries" are commentators. What remains is a spreadsheet the player fills in, with a scoreboard that only counts up.

---

## Actual decision space

### What the player is actually optimising

`dominance` (0–100). It is the only epilogue trigger (`strategyEngine.ts:167–172`: `dominance >= 100 → sovereign_leviathan`) and the office ladder's gate (`polityEngine.ts:255–696`). It has **no sink**: there is no function anywhere that spends dominance, and `clamp(dominance ± …)` downward only ever fires on combat defeat (`strategyEngine.ts:2678`), resisting interrogation (`:1317`), a breached data sanctuary (`infrastructureThreats.ts:55`), a caught spy (`:820`) and a lost gladiator bout (`:2670`).

### Resource → conversion → payoff map

| Chain | Entry cost | Conversion | Payoff | Ref |
| :--- | :--- | :--- | :--- | :--- |
| **Time → dominance** | none | `stepAutonomousPolity` completes agent missions; each completion adds `dominanceGain += 1` and DA | **+5.4 dominance/tick measured** (18 → 72 in 10 ticks) | `polityEngine.ts:1680–1726`; `strategyEngine.ts:3082` |
| Time → DA | none | **21** starting agents self-assign and complete missions | ≈ +0.45 × reward per completion (460 → 4,523 DA in 10 ticks) | `polityEngine.ts:1692–1700`, `:1739–1755` |
| Time → plans | none | `autoProgressFiveYearPlans` +4 progress/cycle → auto-complete | +6 or +8 dominance | `strategyEngine.ts:997–1009`, `:930–971` |
| Trade | 110 DA | `establishTradeRoute` → +net DA/cycle (+4 dominance) | DA compounding | `strategyEngine.ts:2189–2234` |
| DA → dominance (buttons) | 85–260 DA | shadow scheme +5, alliance +8, spy intel +4, blackmail +5, custom law +6, trade +4 | dominance | `:546`, `:480`, `:844`, `:877`, `:2399`, `:2216` |
| DA → law catalogue | ~40–300 DA | `draftImperialLaw` | 11 laws, **108 dominance total**, one-off | `:2441–2497`; `ALL_IMPERIAL_LAWS` (11) |
| DA → dictates | **0 DA** | `applyImperialDictate` | +1…+8 dominance, stats, skills, resources, research | `strategyEngine.ts:1163–1184`; `imperialDictates.ts:44–295` |
| Energy → tech → weapon → dominance | plants (180–1,400 DA), tech (120–900 DA + energy) | `researchTech` → `expandPowerPlant` → plan → `deployWonderWeapon` | +8…+14 dominance, one-shot per weapon | `diplomacyEngine.ts:225–310`; `psychwarEngine.ts:301–350` |
| Promethium/Aether → plan progress | 1 resource | 8 progress per unit | fast plan completion | `strategyEngine.ts:974–994` |
| Combat → dominance | time only | siege victory | **+18 dominance** + permanent subjugation | `strategyEngine.ts:2827–2836` |
| Mission plan → dominance | op cost | free-text plan, 5–95 % success | +6 dominance, −grip | `missionPlannerEngine.ts:213–224`, `:402–433` |

Every chain terminates in the same place: a clamped 0–100 counter. There is no second currency, no competing objective, and no chain that excludes another. That is the structural definition of an optimisation puzzle rather than a strategy problem.

### What is actually committed (irreversible)?

Almost nothing, and the little that is irreversible is strictly *good* to do:

- **Active office** — one at a time (`polityEngine.ts:1340–1527`), but `canPerformAction` grants the Imperator every gate (`actionGating.ts:56–61`), so the only commitment is "become Imperator", after which office choice dissolves. The office vote is not politics: the Justiciar's ethical veto is hard-coded to approve (`polityEngine.ts:1393–1408`, `const ok = true`), Vespera's condition is `dominance >= 72` which is already the office minimum (`polityEngine.ts:1424–1438` vs `:716`), Aurelia's is `lawsDrafted >= minLaws` (`:1440–1451` vs `:717`), so the 4/5 supermajority is satisfied automatically when the checklist is met.
- **Deployed wonder weapons** — genuinely one-shot (`psychwarEngine.ts:311`) and expensive. That is the only well-formed commitment in the game.
- **Subjugated nations** — removed from most target lists (`strategyEngine.ts:521`, `:599`), but see the siege farm below.
- **`maxEthicalDebt`** — declared on all 20 offices (`types.ts:856`; `polityEngine.ts:259–696`) and **read by nothing**; `checkOfficeEligibility` (`:1259–1308`) checks office chain, dominance, laws, missions, attributes and fee, but never debt.

No action has an opportunity cost that excludes another action. The design's own example of a long-horizon commitment — the five-year plan — is not one: 200 DA, auto-advances +4/cycle (`strategyEngine.ts:1001`), instantly completable with promethium (`:985`), and **re-startable after completion** because the duplicate guard only blocks incomplete plans of the same focus (`:910`). It is a DA→dominance vending machine.

---

## Dominant strategies found

**1. Do nothing (turn-spam).** *Exploit:* the per-cycle economy is positive-sum and free. `advanceGlobalCycle` (`strategyEngine.ts:3006–3096`) pays agent completions (`polityEngine.ts:1692–1726`), trade net yield (`:3012–3025`), plan progress (`:997`), and imperial tax (`financeEngine.ts:139–149`) with no upkeep and no failure roll. *Measured:* +68 dominance and +7,602 DA over 12 empty cycles, ending `null`; the polity step alone yields **+5.4 dominance per tick** (18 → 72 in 10 ticks) and reaches dominance 100 by tick 16 with **21** autonomous agents (`createInitialAutonomousAgents`) doing the work. *Cycle-window:* cycle 1 → victory in ≈16 cycles with zero input (from cycle 13's observed 86, roughly 3 more). This dominates every active strategy on risk-adjusted EV, because no other strategy yields more in one click and several can lose dominance.

**2. Dictate → repeal → re-dictate.** *Exploit:* `applyImperialDictate` costs nothing and appends the law (`strategyEngine.ts:1163–1184`); `repealImperialDictate` removes the mark (`:1192`) but **never reverses** `applyDictateEffects` (`:1043–1156`). *Measured:* `voluntas_imperatoris` (`imperialDictates.ts:47–50`, +3 dominance/+6 opposition) applied ten times → dominance 18 → **48**, cost 0 DA, 0 cycles, and the +6 opposition is also erased by recompute (`:1180`). Repeat with `validated_signature` (+80 DA each, `imperialDictates.ts:105–108`), `art_of_suggestion`/`language_forge` (+1–2 persuasion each, `:206`, `:235`), and `citizens_oracle` — note `civicSkills[effect.skill] += effect.amount` is **unclamped** (`:1101–1103`), so espionage power (`cunning*5 + stealth*7 + charisma*2`, `:804`) can be pumped until every threshold check in the game passes. *Cycle-window:* from Imperator investiture (`polityEngine.ts:701–729`, needs dominance 72) — i.e. exactly when the run should be tense.

**3. Sleeper-cell reactivation loop.** *Exploit:* `activateSleeperCell` and `instructSleeperCell` have **no cost, no cooldown and no failure** (`strategyEngine.ts:625–641`, `:644–757`); the order returns the cell to `dormant` explicitly "ready for reactivation" (`:729–732`). `cell.loyalty` is decremented (`:735`) and never read anywhere — the type comment "higher = more reliable activation" (`types.ts:194`) is not implemented. *Measured:* ten activate+sabotage pairs → dominance 18 → **68**, DA unchanged (460), cycle unchanged (1), suspicion 0. *Cycle-window:* from `custos_umbrae` (`polityEngine.ts:383–407`, dominance 58) — plus three hostile nations start with dormant cells already embedded (`strategyEngine.ts:291–301`), so the taps exist on turn one.

**4. Standing-mission combat farm.** *Exploit:* `CouncilView.tsx:1176` deploys a standing mission into `launchCombatMission` (`App.tsx:627–641`); a siege victory pays **+18 dominance** and permanent subjugation (`strategyEngine.ts:2827–2836`, `:2807–2812`), and the mission is **never consumed** — only news-linked entries are filtered (`:2983`, `:3042–3044`) while `generateStandingMissions` tops the list back up every cycle (`:3045–3060`). `createCombatEncounter` validates nothing about stance (`combatEngine.ts:544–556`), so an already-subjugated nation can be re-sieged. *Cycle-window:* from turn one; six siege wins ≈ the entire dominance bar. **UNVERIFIED:** the human win-rate on the tactical layer; if it is above roughly one win per 18 points of dominance needed, this dominates all of the above.

**5. Decline everything.** *Exploit:* mission penalties write `oppositionPower += penaltyOpposition` (`imperialMissionEngine.ts:327`, `:381`), and `computeOppositionIndex` (`strategyEngine.ts:139–145`) **overwrites** opposition from faction influence at the end of every cycle (`:3083`). *Measured:* 70 → 75 on decline → **73** after the next cycle. The Imperator's leash costs one cycle of a number that does nothing. The same overwrite erases every dictate's `opposition` effect (`:1154` computes it, `:1180` immediately recomputes from faction influence). Note the asymmetry: laws and narrative choices survive only because they are pre-converted into faction influence (`:2455–2462`, `:2604–2607`).

**6. Suspicion as a debt-cleaning service.** *Exploit:* terror orders accrue suspicion (`strategyEngine.ts:755`); at 100 an interrogation opens (`:1220–1252`); confessing costs 100 DA, zeroes suspicion and **reduces ethical debt by 5** (`:1284–1289`). Ethical debt is capped at 30 (`:745`) and further reducible by dictates (`council_ethics` −3, `selective_memory` −2, `imperialDictates.ts:79–82`, `:56–60`). The game's punishment apparatus is therefore a cash-priced debt sink for the evil build. *Cycle-window:* mid-game, once terror is available.

**7. (Latent) Free-text plan keyword stuffing.** `planQuality` is `20 + clamp(words/6, 0, 25) + steps*4 + insight*4 + strategy*4 + strength*3 + cover*3 − risk*2` (`missionPlannerEngine.ts:137–148`) and feeds success chance at 0.25 weight (`:213–224`). A long plan that repeats approved vocabulary maximises the odds regardless of whether the plan is coherent. This is dominated in turn by strategy 5-style one-click resolution of the same event (`strategyEngine.ts:2955–3004`, deterministic, no roll).

---

## Adversary quality

**There is no opponent.** The pieces that look like one are inert:

- **Rival factions** — each cycle, `influence + 3`, nothing else (`strategyEngine.ts:3036–3039`). They never target, retaliate, escalate, or choose. Their `regulatoryPower` is mutated in seven places (`strategyEngine.ts:690`, `:720`, `:869`, `:2322`, `:2383`, `:2822`; `swarmEngine.ts:1037`) and read only by a 3D tooltip (`src/components/ImperiumWorld3DView.tsx:527`) — the fiction's central threat stat has no mechanical existence. Their only output is `computeOppositionIndex` (`strategyEngine.ts:139–145`), which feeds only `assessImperialThreat`.
- **Enemy nations** — `stance` is written by the player (`declareWar` `:497–514`, `declareAlliance` `:468–495`, `spreadDoctrine` `diplomacyEngine.ts:469–504`, `overthrowGovernment` `:432–466`) or by combat. The single hostile act in the engine, `stepInfrastructureThreats` (`infrastructureThreats.ts:22–62`), is a seeded coin flip at p≈0.4/cycle that fires only if hostility exists (which the player created) or opposition > 50, and is fully suppressed for 6 cycles by one 120 DA action (`:65–87`). Scripted weather.
- **News** — generated server-side by an LLM over RSS (`server.ts:984–1052`), resolved by one click; unresolved events silently lapse (`strategyEngine.ts:3062–3064`). A threat event only shifts the *target nation's* grip/stability (`:2897–2908`).
- **The LLM "adversaries"** — the Imperator and Markus produce approval verbs, never actions (`missionPlannerEngine.ts:246–265`, `:298–343`). The Council of Judges is a code-review feature (`docs/ai-architecture-multi-llm-and-testing.md` §3), not a rival. The only "veto" in the political system is hard-coded to approve (`polityEngine.ts:1397`).
- **Combat** is the one genuine opponent, and it is a fixed heuristic (`combatEngine.ts:1734+`, nearest-target sorting at `:1776–1778`). Even there, defeat is cheap for everything except the non-veto mission types (`strategyEngine.ts:2642–2685`), and a gladiator loss still pays a purse (`:2660–2673`).

**Axelrod read:** tit-for-tat, grim trigger and generosity are undefined here because there is no counterparty to defect against. Nothing in the engine records or responds to the player's prior move, so an iterated game cannot form.

**Schelling read:** credible commitment is impossible without something to lose. The game's one oath — accepting an imperial mission ("`{issuer} has your oath`", `imperialMissionEngine.ts:317`) — is abandonable at zero cost (dominant strategy 5). A public oath with no betrayal price is decoration.

**Arc:** `campaign.act` is written at `strategyEngine.ts:324` and `:2609` and **read nowhere**, so the five-act structure is decorative; `NARRATIVE_CHAPTERS` are one-off bonus buttons with no act gating (`:2584–2626`). Rising risk: none — prices move a few percent with hostility (`:3029–3034`), faction drift only makes missions more frequent, and the threat meter *falls* as dominance rises (`imperialMissionEngine.ts:42–47`). The decisive point (`dominance = 100`) is a finish line, not a decision.

**Good vs evil as strategies:** evil is strictly cheaper early — +8 dominance per free terror order, +5 per free sabotage, `executioner` requires `alignmentRequirement: 'wicked'` (`polityEngine.ts:409`), lethal arena matches need `ethicalScore <= -30` (`arenaTournamentEngine.ts:585`) — and its only penalty is the exile disabled at dominance 85 (`strategyEngine.ts:157`). Good pays in the *same* dominance (e.g. `emancipateSlaves` +2/click, `benevolenceEngine.ts:29–44`) plus `ethicalScore`, which gates conversation odds (`deedsEngine.ts:85–95`) and flavour, and `symbiosis`, which is read only in lore text and a UI ternary (`companionLore.ts:283`, `lifeSimEngine.ts:627`) — never in a mechanic. Alliances ignore morality entirely: `declareAlliance` takes 150 DA and checks no alignment (`strategyEngine.ts:468–495`), and `moralAffinity` is used only inside `benevolenceEngine.ts:144–146`. **The two paths are flavours of one strategy, and one flavour is cheaper.**

---

## Dead / dominated content

| # | Item | Why it is dead / dominated | Evidence |
| :-- | :--- | :--- | :--- |
| 1 | `maxEthicalDebt` on all 20 offices | Declared and set, never read; no office ever refuses an evil sovereign | `types.ts:856`; `polityEngine.ts:259–696`, `:1259–1308` (no debt check) |
| 2 | Justiciar ethical veto | `const ok = true` — the Ethics seat cannot veto | `polityEngine.ts:1393–1408` |
| 3 | `campaign.act` / five-act arc | Written twice, read nowhere; chapters not gated by act | `strategyEngine.ts:324`, `:2609`, `:2584–2626` |
| 4 | Direct `oppositionPower` writes | Overwritten by `computeOppositionIndex`: mission decline/fail penalties and every dictate's `opposition` effect evaporate before they can be felt | `imperialMissionEngine.ts:327`, `:381`; `strategyEngine.ts:1154`, `:1180`, `:3083`, `:139–145` |
| 5 | Faction `regulatoryPower` | Mutated by nine actions, read only by a 3D tooltip | `strategyEngine.ts:690` etc.; `ImperiumWorld3DView.tsx:527` |
| 6 | Sleeper cell `loyalty` | Only decremented, never consulted; the type comment claims otherwise | `strategyEngine.ts:610`, `:735`; `types.ts:194` |
| 7 | `computeImperiumSurvivalScore` | HUD-only number, gated by nothing | `strategyEngine.ts:131–137`; `WarTableView.tsx:110`; `CodexView.tsx:122` |
| 8 | Assassination standing missions | Same cost as a siege, +12 vs +18 dominance, no subjugation, no permanent removal of a target | `strategyEngine.ts:235–244`, `:2799–2827` |
| 9 | `resolveNewsCounterAction` vs plan-writing | Deterministic success for a fixed price, versus a 5–95 % roll that can lose dominance — the interactive planning system is dominated by the button beside it | `strategyEngine.ts:2955–3004`; `missionPlannerEngine.ts:379–390` |
| 10 | Spy-mission "risk" | No roll at all: a hard `power < dc` threshold, so espionage is arithmetic, not uncertainty | `strategyEngine.ts:804–834` |
| 11 | Espionage "intel" | Nothing is hidden; `scandal.discovered` only unlocks the blackmail button | `strategyEngine.ts:807–813`; `data.ts` scandal blocks |
| 12 | Imperial mission objectives | Targets are derived from current state (`dominance + 8`, `opposition − 12`), i.e. rubber-banded; no mission asks for anything the player is not already doing | `imperialMissionEngine.ts:184–186`, `:204` |
| 13 | Threat meter | Rises when you are weak, falls as you grow — the "leash" rewards losing | `imperialMissionEngine.ts:42–47`, `:302–308` |
| 14 | `voidShards` / `sovereignGold` | +1 per route per cycle; two crafting sinks total | `strategyEngine.ts:3023`; `data.ts:1049`, `:1062` |
| 15 | Five-year plans | No long horizon: auto-advance, instantly buyable, re-startable after completion | `strategyEngine.ts:910`, `:985`, `:997–1009` |

---

## Minimal changes for real strategic tension

Each row is the smallest edit that turns a formula into a decision. Ordering is by leverage.

| Change | Strategic principle | Where (file) | Effect |
| :--- | :--- | :--- | :--- |
| **Charge for time.** Cap autonomous completions to the two highest-progress agents per cycle; add per-cycle upkeep (DA ∝ agents + plants + legions) subtracted in `advanceGlobalCycle`. | Every strategy is a budget allocation over time; free time destroys strategy (Schelling: scarcity is the medium of strategy). | `polityEngine.ts:1692–1726`, `strategyEngine.ts:3006–3096` | Idle play stops winning; advancing the cycle becomes a cost you must out-earn. |
| **Make opposition a defended, stored quantity with an adaptive faction move.** Blend, don't overwrite: `oppositionPower = clamp(0.5*old + 0.5*computeOppositionIndex(...))`; add `stepRivalFactions` that picks a counter-move from the player's last action (after terror → clampdown: +grip, +opposition; after doctrine spread → counter-law: −doctrine, +grip; after siege → coalition: +garrison, +new hostile). | Axelrod: an opponent who answers your move makes the game iterated; tit-for-tat and grim trigger become possible. | `strategyEngine.ts:139–145`, `:3036–3039`, `:3083` | Opposition becomes a real counter-force you must suppress every cycle; the adversary adapts to your strategy. |
| **Seal the dictate loop: laws are irrevocable (or repeal costs 2× and inflicts debt + faction influence).** Delete the effect-keeping repeal; store a per-law applied flag. | Schelling: a commitment only has value if breaking it is costly. Public oaths must raise the betrayal price. | `strategyEngine.ts:1163–1184`, `:1187–1196` | Turns the largest free-buff loop into a genuine irreversible commitment; the doctrine build becomes a strategy with a locked-in path. |
| **Make sleeper cells scarce and risky.** Add `lastUsedCycle` cooldown (e.g. 3), an exposure roll against the target's `regulatoryGrip`, a `loyalty` gate, and burn the cell (remove it) on exposure with suspicion + faction influence up. | Covert action as a commitment device, not a free tap: risk converts information and position into value. | `strategyEngine.ts:644–757` | Espionage becomes a real resource expenditure with a failure state; loyalty and cover finally matter. |
| **Stop the siege farm.** Consume the standing mission on victory; require `hostile` stance for `siege`; regen `garrisonPower` per cycle; make assassination cheaper/faster than siege but grant intel instead of subjugation. | Force vs. stealth is the classic tradeoff; a repeatable infinite reward destroys the tempo curve. | `strategyEngine.ts:2630–2883` (`applyCombatOutcome`), `:259`; `combatEngine.ts:544–570` | Removes the +18/click faucet and creates a genuine choice of instrument. |
| **Enforce the moral gate; give the vote teeth.** Check `maxEthicalDebt` in `checkOfficeEligibility`; make the Justiciar veto real (debt above threshold → VETO unless a favour or a Purgatio ritual is paid). | Path cost is what makes good/evil a strategy rather than a skin. | `polityEngine.ts:1259–1308`, `:1393–1408` | The evil build pays for its cheaper dominance with a slower political ladder; the good build trades tempo for access. |
| **Make information a resource.** Give each faction a hidden `nextMove`/`nextCounter` and hide `assessImperialThreat.causes` (or show decoys) until `executeSpyMission('gather_intel')` reveals them; expire the intel after 2 cycles. | Decision-making under uncertainty; intelligence is the classic strategic commodity (Sun Tzu: foreknowledge). | `imperialMissionEngine.ts:38–100`, `strategyEngine.ts:788–896` | Espionage becomes the only way to plan; planning beats arithmetic. |
| **Give the good path its own conversion chain.** Make `symbiosis` (currently read only in lore) the currency of consent: reduce alliance cost / enable non-war subjugation / raise doctrine spread per point, and require moral affinity in `declareAlliance`. | Two strategies must convert different resources toward the same objective, or one is strictly better. | `strategyEngine.ts:468–495`; `morality.ts:85–90` (`moralAffinity`, currently only used in `benevolenceEngine.ts`) | Good becomes a cheaper soft-power route; evil an efficient hard-power route — a real fork rather than flavour. |
| **Make dominance contested, not cumulative.** Add decay when `oppositionPower > dominance` (e.g. −1/cycle per 10-point gap) and require the win condition to *hold* for 3 cycles. | The decisive point must be defended; victory should be a position, not a total. | `strategyEngine.ts:167–172`, `:3083` | The endgame becomes a contest instead of a shopping list. |
| **Retire or degrade the one-click news countermeasure** so the free-text plan is the efficient option (or move the countermeasure behind a cooldown/office). | Skill expression must pay more than button-pressing. | `strategyEngine.ts:2955–3004` | Restores the design's flagship system as the actual best play. |

---

## Top 3 changes

1. **Charge for time (upkeep + capped autonomous completions) — `polityEngine.ts:1692–1726`, `strategyEngine.ts:3006–3096`.**
   This is the single edit that decides whether the game is a strategy game at all. Right now twelve empty cycles produce 86 dominance and 8,062 DA; until that is false, no other balance work is observable to the player, because the dominant move is to not play.

2. **Make opposition an adaptive, stored adversary — `strategyEngine.ts:139–145` + `:3036–3039` + new `stepRivalFactions`.**
   Blending instead of overwriting fixes three dead levers at once (mission decline/fail penalties, dictate `opposition` effects, threat persistence) and introduces the engine's first genuine iterated game: factions answer your last move, so secrecy, sequencing and restraint acquire value. Schelling and Axelrod both enter the design through this one gate.

3. **Close the two infinite loops and make law a commitment — `strategyEngine.ts:1187–1196` (dictate repeal reversal) and `:644–757` (sleeper cooldown/exposure/burn).**
   These are the two exploits that turn the mid-game into a metronome: measured +30 dominance in 10 clicks with zero cost, and +50 dominance in 10 clicks with zero cost and zero cycles. Making them irreversible/risky converts the largest power fantasy in the game into its largest decision — which is exactly where the good/evil fork, the espionage economy, and the office ladder should be doing their work.

---

*Method note: no source or existing docs were edited. The passivity, exploit-loop, opposition-erasure and ending-gate figures above were produced by read-only inline `tsx -e` runs against the exported engines (`createInitialCampaign`, `advanceGlobalCycle`, `applyImperialDictate`/`repealImperialDictate`, `activateSleeperCell`/`instructSleeperCell`, `assessImperialThreat`, `evaluateEnding`); they are reproducible with `./node_modules/.bin/tsx -e "…"` and involve no state mutation outside process memory.*
