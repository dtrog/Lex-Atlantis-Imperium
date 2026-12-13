# Power-Dynamics Audit — *Lex Atlantis: Imperium* (Machiavellian lens)

> **Question.** Do the mechanics make power feel like the subject, or only the prose?
>
> **Verdict.** Power is **narrated**, not **priced**. The game has five genuinely good power systems — sleeper cells, blackmail, deferred atrocity debt, the interrogation gate, and fiscal upkeep — and around them a thick layer of court prose that asserts a shadow rule the player never has to obey. Markus Vellus is the worst offender: he is the antagonist, the narrator, and the only character whose attention is measured — yet his attention has no bill, his judgements change no number, his betrayal cannot happen, and his takeover removes the one ordinary way to lose. Meanwhile the player cannot be lied to, cannot be betrayed by a councillor, cannot lose a province once taken, and cannot buy a vote. The archive says "the Chancery holds the ledger". The code says the Chancery holds a style guide.

**Method.** Read `CLAUDE.md`, `docs/zersetzung-and-propaganda.md`, `docs/lore-doctrine-and-culture.md`, `docs/feature-overview-good-and-evil.md`, `docs/gameplay-complete-guide.md`, `docs/finance-engine.md`; read the engines `markusTutorEngine.ts`, `strategyEngine.ts` (cycle loop, endings, companion bond, spy missions, faction drift), `polityEngine.ts` (BFT vote), `missionPlannerEngine.ts`, `npcDisposition.ts`, `atrocityDebt.ts`, `propagandaEngine.ts`, `diplomacyEngine.ts`, `financeEngine.ts`, `imperatorTemperament.ts`, `types.ts` (state shapes), and the UI surfaces `PolityView`, `CouncilView`, `WarTableView`, `ImperatorDispositionPanel`; grepped every claim of informants, betrayal, uncertainty and hidden leverage. Every finding below was confirmed against the code, not against another guide. Ten findings, ranked; each names state fields, formula shape, trigger, existing UI surface, save impact, and how a min-maxer would break it. Classification: **[WIRE]** = the mechanic already exists and is inert/dead; **[ADD]** = new mechanic on existing state; **[DOC]** = prose claims a mechanic that does not exist. Baseline: `npm run lint` clean, `npm test` green before I started.

---

## F1 · P0 · [ADD] · The Shadow Chancellor's takeover is a free upgrade: shadow rule removes the only ordinary loss condition and charges nothing

**Evidence**
- Takeover is automatic at the *Tutored* competence tier and forced by winning the *speculator* vote: `src/game/markusTutorEngine.ts:150` (`MARKUS_TAKEOVER_TIER = 2`), `:226-227` (takeover fires when the tier is reached), `:263-273` (`forceMarkusTakeover`); `src/game/polityEngine.ts:1639` (a winning `speculator` application calls `forceMarkusTakeover`).
- `companion_exile` is the only loss condition reachable from ordinary play: `src/game/strategyEngine.ts:175-191` (`evaluateEnding`), condition at `:181-182`, requires `companionEnded && companionBond.discontent >= 100`.
- After takeover that is impossible: `src/game/strategyEngine.ts:1981-1985` computes `discontent = takenOver ? Math.min(99, rawDiscontent) : rawDiscontent`, and `:2035-2068` (`endCompanionship`, `chooseCompanion`) refuse to release his seat. The cap makes `>= 100` unreachable.
- Nothing else consumes the state: `markusAttention` / `markusTakeover` are read only to suppress the exile (`strategyEngine.ts:1981`, `:2036`, `:2058`), to pick portrait text (`src/game/companionLore.ts:251`), and to normalise saves (`src/game/saveSystem.ts:1057-1076`). There is no tribute, no dissent, no order, no counter-lever. The most feared office in the Imperium is therefore a *safety upgrade plus +5 Dominance*.

**Why it matters.** The thesis is that the sovereign is an instrument of the shadow chancery; the mechanics reward the player for being chosen. The player learns exactly the wrong lesson: submission is free, and the chancellor's "choosing" you is strictly good news.

**Mechanic — The Chancery's Due** (minimal, reuses the mandate system)
- New optional field: `markusDispleasure?: number` (0–100, default 0). Written once at takeover.
- Every cycle after `takenOver`, one `standingMissions` entry must carry `issuer: 'markus'` (the existing generator already produces Markus-issued mandates with `penaltyOpposition` 4–6: `src/game/imperialMissionEngine.ts:203-273`). If no Markus mandate is active, one is issued.
- Displeasure formula (shape, not final numbers):
  - decline a Markus mandate `+12`; let it expire `+8`; every cycle owning the Chancery with no Markus mandate active `+6`;
  - complete a Markus mandate `−15`; each `markusApproval === 'approve'` on a planned operation `−5` (see F2);
  - clamp `0..100`.
- Collection: at `>= 60`, next cycle he takes rent — `dinarii −= min(200, round(0.10 × dinarii))`, `imperialSuspicion += 15`, one `polityChronicleEntry`; at `>= 100`, one purge — remove the lowest-`loyalty` entry from `autonomousAgents`, `dominance −= 10`, `imperialSuspicion += 20`, displeasure reset to `50`. (Whether that can escalate to a terminal ending is a captain decision, D1.)
- Trigger: `campaign.markusAttention?.takenOver || campaign.markusTakeover`.
- UI: `src/components/ImperatorDispositionPanel.tsx:54-58` already renders Markus's tier and his latest tutor line under the heading "Shadow Chancery Active"; add the displeasure reading and the next collection threshold there. No new screen.
- Save compat: optional number; normaliser default `0` beside `markusAttention` (`src/game/saveSystem.ts:1057`). Old saves simply start at 0.
- Abuse check: refusing everything spirals to the purge, so refusal is not a strategy. Farming complete-mandate relief is time-gated (mandates are objectives, not clicks) and capped by one active mandate. Only `issuer === 'markus'` may move the meter, so ordinary Imperator mandates cannot be farmed for relief.

---

## F2 · P0 · [WIRE] · Markus grades every plan and nothing happens — his verdict never reaches a ledger

**Evidence**
- `src/game/missionPlannerEngine.ts:269-270` computes `markusApproval` from the plan's `machiavellian` score (`>= 60` approve, `<= 35` disapprove).
- Rewards ignore it: `:400` builds `favorSuspicion` from `imperatorApproval` only; the success/failure reward blocks (`:414-445`) read `imperatorApproval`, never `markusApproval`.
- `:481` turns it into a sentence, `:508-509` stores the sentence. Grep across `src/`: `markusApproval` appears only in `types.ts:251`, `missionPlannerEngine.ts`, and `src/components/WarTableView.tsx:679` — i.e. computed, printed, and forgotten.
- The UI actively implies consequence: War Table prints "Markus Vellus: *approve* the plan (61/100 Machiavellian)" (`WarTableView.tsx:679`) and his reaction (`:702`).

**Why it matters.** The antagonist is a judge. If his judgement is cosmetic, the player learns to perform for the Imperator's mood rather than for the shadow court, and the whole "deniability, not decency" doctrine is decoration.

**Fix (no new fields, 4 lines + tests)**
- `approve`: `alignment.shadow += 2`, `markusDispleasure −= 5` (when F1 exists; otherwise `markusAttention.noticeCount` untouched), and `+4` Dominance on success instead of `+6` only if the plan also pleased the Imperator.
- `disapprove`: `imperialSuspicion += 5`, `markusDispleasure += 10`, and no Dominance bonus from the operation.
- `neutral`: unchanged.
- Guard: relief only once per cycle (the mission settlement already happens once).
- UI: none needed (War Table already prints the verdict).
- Docs: `docs/gameplay-complete-guide.md` combat/mission section should state what his approval moves; add a parity row if the values become load-bearing (D2 of the parity registry).
- Abuse check: `machiavellian` is keyword-driven (`missionPlannerEngine.ts:201-250` include insight/strategy/cover keywords), so an approve could be farmed by writing the magic words. The relief cap (`−5`/cycle, sharing the +12 refusal scale) makes farming dominate only if the player also runs the missions; acceptable for a text-planning system whose cost is the operation itself. If keyword-farming is observed, gate the relief on `planQuality` too.

---

## F3 · P1 · [WIRE + DOC] · Betrayal cannot happen: the reaction is defined, weighted, and unreachable; the Codex says dispositions drive refusals and volunteers

**Evidence**
- `src/game/npcDisposition.ts:11` defines `ReactionKind` including `'betray'` and `'exploit'`; `:186` documents "drastic reactions (betrayal / denouncement / open help)".
- No archetype can produce either: the nine archetypes (`:44-144`) map to `flatter`, `comply`, `denounce`, `withdraw`, `help` only. `'betray'` appears exactly once as a weight-map key (`:194`) and never as a return value; `'exploit'` likewise (`:198`).
- The only consumer is narration: `dispositionLine` (`:189-205`) returns a string, appended to `voiceLines` in `src/game/strategyEngine.ts:3776`. Nothing in `autonomousAgents`, `loyalty`, `polityChronicle`, treasury or suspicion changes when an NPC "betrays" you.
- Prose claim: `docs/feature-overview-good-and-evil.md:28` — "NPC dispositions (refusals, courtship matches, mission volunteers)". The engine is imported only for `dispositionLine` (`grep -rn "npcDisposition" src/` → `strategyEngine.ts:6` only), so none of those three behaviours exist.

**Why it matters.** Betrayal is the currency of a power game. Here the player can never lose an agent, never be sold out on a mission, never discover that the spymaster kept his own list — although the archive says exactly that.

**Fix (existing fields only)**
- Assign producers: `spymaster.towardBenevolent = 'betray'` (merciful throne → he sells what he knows) and `clerk.towardWicked = 'exploit'` (a wicked throne invites skimming).
- Effect when `dispositionLine` selects a drastic reaction at the existing `cycle % 5 === 0` cadence (`npcDisposition.ts:191`):
  - `betray`: the agent's `loyalty − 25`, `imperialSuspicion += 8`, `dominance − 3`, and if the agent is currently on an autonomous mission, the mission's `dinarii` reward is lost; append a `polityChronicleEntry`.
  - `exploit`: `dinarii − 25` (skim), no suspicion — the corruption the player tolerates.
- UI: the Polity chronicle and `markusBriefing` already carry this class of event; no new screen.
- Docs: narrow `feature-overview:28` to what is implemented, or wire refusals/courtship/volunteers in a later sprint (captain decision, D5).
- Save: no new fields (`autonomousAgents[].loyalty`, `polityChronicle`, `dominance`, `imperialSuspicion` all exist).
- Abuse check: deterministic and predictable (`cycle % 5`), so a player can pre-empt by raising loyalty — `authorityLifeEngine.ts:94` gives +2/cycle and `familyRelationships.ts:152` +6 per completed mission. That is the intended counter-play, not an exploit. Do not let the same agent be hit twice within one cadence window.

---

## F4 · P1 · [WIRE] · Favors are printed, not counted: the BFT vote computes `hasFavor` and then ignores it, while swarm BFT spends it

**Evidence**
- `src/game/polityEngine.ts:1510` computes `hasFavor` for the Ethics seat; `:1515` decides `ok` from `ethicalDebt <= maxEthicalDebt` alone; `:1522` uses `hasFavor` only in the rationale string. A favor never changes an investiture outcome.
- Contrast: `src/game/swarmEngine.ts:635` — `const approve = score >= 52 || voter.relationship.owedFavors > 0;` — in swarm BFT a favor *does* buy a vote.
- Docs: `docs/gameplay-complete-guide.md:345` quotes Markus — "Every coin you give buys a loyalty that votes for you" — and `:107-126` documents the veto table as stat-only. So the game both promises and denies purchased loyalty.

**Why it matters.** The office ladder is the spine of political ambition; if votes are pure arithmetic, there is no politics in the politest sense — no horse-trading, no debt of gratitude called in, no cost to being owed.

**Fix (existing fields, 3 lines + tests)**
- `ok = campaign.alignment.ethicalDebt <= def.requirements.maxEthicalDebt || hasFavor;`
- When the favor is what carried the vote, spend it: `owedFavors -= 1` (set the Justiciar's relationship in the returned state), and put the debt in the rationale ("a favor called in").
- Keep the other four voters stat-based in this pass (they are documented as such); only the Ethics veto is a discretionary, personal judgement, which is also the realistic Roman reading (*gratia*).
- Docs: update `gameplay-complete-guide.md:115-126` veto table and add a `docParityRegistry` row for the favor-override rule.
- Save: no new fields.
- Abuse check: favors are bounded — granted `+2` per completed autonomous mission (`lifeSimEngine.ts:972`), seeded at `index % 3` (`polityEngine.ts:885`), and now consumed. Cap one favor per application and refuse to spend the same favor twice (it is decremented in the returned state). No infinite investiture loop because office assumption already costs `50 DA` / fresh applications cost their fee.

---

## F5 · P1 · [ADD] · The archive knows everything: there is no uncertainty channel, so no power requires inference

**Evidence**
- Every meter is exact and printed raw: `PolityView.tsx:1383` ("Suspicion 37"), `CouncilView.tsx:992` ("Global Opposition: 62%"), `WarTableView.tsx:863` (Reg Grip), `:875` (Stability), `:946` (Doctrine spread), `:1282` (Infiltration). `CampaignState` carries the true numbers (`types.ts:2046-2052`, `:1633-1659` for `NationState`), and no field records confidence.
- Grep finds no uncertainty vocabulary in the strategy layer: only `swarmEngine.ts:621-643` uses "confidence", and that is the BFT voters' self-reported score, not a report about the world.
- The engine's own narration leans on hidden information ("Markus Vellus: *'…once their scandal is unearthed, we will know whether to blackmail, expose, or draft a counter-law'*", `strategyEngine.ts:837-838`) while the UI shows the player everything he claims to be withholding.

**Why it matters.** Power is the ability to act on partial information and to be unsure whom to trust. A transparent dashboard turns statecraft into bookkeeping: the optimal move is visible, so there is nothing to be Machiavellian *about*. Thematically, a regime built on surveillance should know the world less well than it claims.

**Fix (derived; no new state, display-only)**
- Pure helper in `diplomacyEngine.ts` next to `spreadDoctrine`:
  `reportNationStat(nation, key, cycle) -> { reported: number, confidence: number, band: number }`
  - `confidence = clamp(25 + 0.7 × (nation.infiltration ?? 0), 25, 95)`; once `infiltration >= 50`, `confidence = 95` (the docs already gate actions at 30/50/100 infiltration, `docs/zersetzung-and-propaganda.md` §IV).
  - `noise = deterministicHash(nation.id + key + cycle) ∈ [−1, 1]`; `band = round((100 − confidence) × scale)` with `scale = 0.25` for `stability`/`regulatoryGrip`, `0.35` for `doctrineSpread`.
  - `reported = clamp(true + noise × band, 0, 100)`.
- Apply in `WarTableView` for the four nation meters (render `≈72% (±8) · confidence 61%`), and optionally quantise Markus's briefings to the nearest 5 while `markusAttention.tier < 3`.
- Actions keep reading the true values — no gameplay bugs, no players losing to invisible dice.
- Save: none. Deterministic by `(id, key, cycle)` so reloading does not re-roll the fog.
- Abuse check: because the fog is presentation-only, a min-maxer is not disadvantaged; the information cost lands on *planning certainty*, which is the point. If the fog later feeds `successChance`, threshold the effect at confidence bands (not raw noise) to avoid save-scumming.
- Captain decision D4: display-only first, or fog that also perturbs `successChance`?

---

## F6 · P1 · [ADD] · Conquest is permanent and safe: subjugated nations cannot revolt, recall their old regime, or betray you

**Evidence**
- `overthrowGovernment` sets `stance: 'subjugated'`, `regulatorAlive: false`, `doctrineSpread: 100`, `stability: 25` (`src/game/diplomacyEngine.ts:470-490`).
- No transition exists in the other direction: grep for `stance === 'subjugated'` shows every use is a guard ("already ours") or a counter; no code path sets `subjugated` back to `hostile`/`neutral`/`allied`.
- The `stability` of a subjugated nation is consumed nowhere; the fiscal loop simply pays tribute `40` minus garrison `25` = `+15 DA/cycle` (`src/game/financeEngine.ts:52`, `:293`). So conquest is pure profit, forever, and the Divus gate ("all 10 nations allied or subjugated") becomes easier with every conquest.
- `NationState` has no loyalty, trust, treaty or resentment field (`types.ts:1633-1659`).

**Why it matters.** An empire that cannot lose a province is not an empire, it is a score. The most Machiavellian question in the game — what does holding power cost? — has no answer for the map.

**Fix (one optional field, existing surfaces)**
- Add `unrest?: number` (0–100, default 0) to `NationState`; normalise in `src/game/saveSystem.ts:396` (the `nations` normaliser, beside `doctrineSpread`/`infiltration` at `:446-450`).
- Per-cycle tick for `stance === 'subjugated'`:
  `unrest += 3 + (35 − stability)/8 − garrisonPower × 2 + (doctrineSpread < 50 ? 2 : 0)`; clamp `0..100`; decay `−2` per cycle when `stability > 50` (so a well-governed province settles).
- At `unrest >= 60`: the province flips to `hostile`, `stability = 40`, `regulatoryGrip += 15`, `imperialSuspicion += 5`, one `polityChronicleEntry`; unrest resets to `0`.
- The player's existing counter-levers: `humanitarianAid` (+10 stability, `docs/feature-overview-good-and-evil.md:197`), garrisons (`garrisonPower`), doctrine spread, and suppression. No new screen; the War Table nation card already shows Stability.
- Save: optional field with default; old saves get `0`.
- Abuse check: ten provinces mean ten unrest ticks — the intended standing cost, not a bug; stability decay while a player schemes keeps it live. Cap `unrest` gain per cycle so a single bad stack cannot chain-revolt the whole map in one turn. Note D3: this interacts with the Divus gate (all 10 allied/subjugated).

---

## F7 · P2 · [WIRE] · Lies are free: `propaganda` and `betrayal` atrocity reprisals are implemented, but nothing ever deposits them

**Evidence**
- `src/game/atrocityDebt.ts:1-14` names six reprisal families and states that `purge`, `propaganda` and `betrayal` are settled "whenever future call sites deposit them"; `:92-99` implements their reprisals (`propaganda` → suspicion `sev/6`; `betrayal` → opposition `sev/2`).
- Actual depositors: `tortureEngine.ts:112`, `tortureEngine.ts:198` (beast interrogation, `torture`), `eugenicsEngine.ts:100`, `:150` (`eugenics`), `slaveEconomyEngine.ts:103` (`slavery`). Grep across `src/`: zero deposits of `propaganda`, `betrayal` or `purge`.
- `spreadPropaganda` (`propagandaEngine.ts:164-256`) already charges DA cost, adds `+5` Shadow / `+3` Tyranny for `black`/`deepfake`, and writes a deed — then stops. Black propaganda, deepfakes, active measures and memetic warfare are *the* lies of the game and none of them curdle into later suspicion.

**Why it matters.** Deferred consequence is the best idea in the game's evil path — it makes vice a loan rather than a purchase. Leaving the lies out of the ledger makes the propaganda tree strictly safer than torture for the same moral coin, which is backwards: lies should be *cheaper now, costlier later*.

**Fix (existing fields only)**
- In `spreadPropaganda`, after the effect block:
  - `black_propaganda` → `depositAtrocityDebt(state, 'propaganda', 30, 'Black propaganda forged');`
  - `deepfake_persona` → `'propaganda', 35`; `active_measures` → `'propaganda', 35`; `memetic_warfare` → `'propaganda', 40`;
  - white/gray/rumor/subversion: no debt (the cheap, reversible lies stay cheap).
- Betrayal: `executeSpyMission` blackmail (`strategyEngine.ts:849-955`, blackmail branch `:924-955`) already pays `+160 DA` and collapses a leader's influence; deposit `'betrayal', 20` there so extortion has a delayed political price.
- Test to add in `atrocityDebt.test.ts`/`propagandaEngine.test.ts`: black propaganda schedules a debt whose settlement raises `imperialSuspicion` (and, for betrayal, `oppositionPower`).
- Docs: state the rule in `docs/zersetzung-and-propaganda.md` §III and add a parity row for the four thresholds.
- Save: none (the queue already exists).
- Abuse check: white/gray remain debt-free, so the good-path efficiency is untouched. Deposit severity is fixed per technique, so spamming the cheapest debt-bearing technique still costs 130–170 DA per strike.

---

## F8 · P2 · [ADD] · Tyranny compounds on paper only: suspicion is a single cliff at 100 and an eraser at confession; between 0 and 99 it changes almost nothing

**Evidence**
- Consumers of `imperialSuspicion`: `imperatorTemperament.ts:50` (`>= 40` nudges the Imperator's target by `+5`), `strategyEngine.ts:1328` (at `>= 100`, `triggerInterrogation`), plus flavour (`npcSentiment.ts`, `strategyEngine.ts:1303-1304` lists charges but punishment depends on confess/resist, not on charge count).
- Confession resets the meter: `resolveInterrogation` → absolution sets `imperialSuspicion = 0` (`characterProgression.test.ts:459-467`). So the meter is one cliff plus one eraser.
- Meanwhile suspicion is *raised* by a dozen systems (torture, vice, sabotage, spectacle, race hazards, beast labs, propaganda, arrest…), all of which are meant to feel risky.

**Why it matters.** Paranoia is the texture of tyranny. Here the player can spend the entire game at suspicion 70 with no denunciation, no confiscation, no friend quietly reporting them — until one day a single event tips 100, and then a confession wipes the slate.

**Fix (graduated bands, no new fields)**
- At `>= 30`: one `autonomousAgent` with the lowest `loyalty` loses `−5` loyalty per cycle (fear spreads; not betrayal).
- At `>= 60`: each cycle, a deterministic `chance(cycle, suspicion)` of a denunciation — one active `tradeRoutes` entry is exposed (`active = false`) and `100 DA` is seized; chronicle entry.
- At `>= 90`: one additional BFT VETO (the Ethics seat's `hasFavor` override no longer applies; see F4) — the court prepares for the fall.
- Confession should cost something: `ethicalDebt += 2`, `dinarii −= 50`, and the charges remain in the chronicle; resist unchanged.
- UI: the existing Suspicion readout (`PolityView.tsx:1383`, `ImperatorDispositionPanel.tsx:118`) gains band labels ("Watched / Denounced / Summoned"); no new screen.
- Save: none.
- Abuse check: confession remains the exit, but now it is a paid one; the bands are deterministic in `cycle` so no re-roll scumming. Do not let the `>= 60` route destruction hit the player's only trade route if they own one — pick deterministically and record it.

---

## F9 · P2 · [ADD] · Rival factions never act against you: their influence drifts upward while you take everything from them

**Evidence**
- Every cycle, non-stigmatised factions gain `+3` influence (`strategyEngine.ts:3691-3694`), and `computeOppositionIndex` averages them plus `notoriety/4` (`:161-167`).
- All other `influence` mutations are player actions (blackmail `−18`, zersetzung `−15`, laws, sieges). No function spends faction influence to harm the player: no counter-intel, no denunciation, no bought vote, no leaked deed.
- Opposition is a pressure gauge only: it feeds the Imperator's temperament (`imperatorTemperament.ts:49`), mission generation (`imperialMissionEngine.ts:201`), market price (`strategyEngine.ts:3688`), and the epilogue (`shadow_syndicate` at `oppositionPower <= 10`). It never removes anything.

**Why it matters.** The game's factions are the natural antagonist for a shadow player; instead they are a dial that resets upward and is only ever turned down. The most interesting enemy in a Machiavellian game — a rival who acts while you look away — is missing.

**Fix (existing fields, one action per cycle)**
- When `max(faction.influence) >= 60`, the leading faction performs one deterministic action per cycle, chosen by `hash(cycle, faction.id) % 3`:
  1. **Leak** — `imperialSuspicion += 6`, chronicle entry naming the faction;
  2. **Sabotage a route** — one active `tradeRoutes` entry becomes `active = false` (the player can repair it);
  3. **Whisper** — one `autonomousAgent` loses `−5` loyalty (disaffection).
- The player's existing counter-levers are real: blackmail (`−18`), zersetzung (`−15`), drafted laws, sieges, and the Intelligence path that unearths scandals. No new screen; the CouncilView faction cards already show influence.
- Save: none.
- Abuse check: influence must exceed 60 to act, and player actions push it down; the `+3` drift means the player must keep investing to keep them quiet (intended). Cap one faction action per cycle so a high-influence map cannot machine-gun the player. Do not target the last remaining trade route if it is the only one — choose deterministically among available targets and skip if none.

---

## Checked and sound (do not "fix" these)

1. **Sleeper cells are genuinely good power design.** Finite assets with a cost to wake (`40 DA`), a loyalty floor below which the cell refuses recall (`SLEEPER_ACTIVATION_LOYALTY = 30`), and a burn on use (`−25` loyalty) — `strategyEngine.ts:617-700`, `:791-793`. Blades, not banners.
2. **Atrocity debt's shape is right.** Severity clamps `0..100`, due date scales with severity (`dueCycle = cycle + 1 + floor(sev/40)`), typed reprisals, NaN-safe inputs — `atrocityDebt.ts:30-42`, `:53-110`; settled in the cycle loop at `strategyEngine.ts:3763`. It needs *more depositors* (F7), not redesign.
3. **The interrogation gate has real teeth.** Resist punishes the player and the family (exiled heirs, lineage laws), confess offers absolution only for a clean record — `strategyEngine.ts:1328-1420`, tested at `characterProgression.test.ts:449-467`.
4. **The evil path is not free in the long run.** `codex_infamiae_exile` at `ethicalDebt >= 24 && dominance < 85` (`strategyEngine.ts:184-186`) plus the Divus world-gate means absolute tyranny still has a failure mode.
5. **Zersetzung's target effects and one-asylum-record rule are careful.** Psyche hit table, target-kind-specific effects, refusal of unknown kinds before spending currency, single asylum record reconciled for legacy duplicates (`propagandaEngine.ts:259-380`; doc §I.3).
6. **Blackmail is a real economy.** `executeSpyMission` pays `+160 DA`, drops influence `−18`, and demands prior intelligence — `strategyEngine.ts:897-955`; the audit branch pays `+180 DA` and `−12` grip (`docs/zersetzung-and-propaganda.md:141-176`).
7. **Upkeep makes power cost money.** Revenue share `0.5`, `0.2` per Dominance, `25` per occupied nation, tribute `40` (`financeEngine.ts:34-64`), with `+15 DA` net for a conquered province — the fiscal argument for empire is now real.
8. **Markus being alignment-neutral is a deliberate, unusual choice and should stay.** `markusCompetence` reads dominance, office rank, deeds, missions, laws and arena wins, never `ethicalScore` (`markusTutorEngine.ts:55-95`) — he notices leverage, not virtue. Keep it; it is the strongest thematic line in the code.

---

## Needs a captain decision

- **D1 — Does the Chancery's Due get a terminal ending?** Recommendation: no new terminal state in this sprint; let Markus remove something the player owns (agent, gold, dominance, a seat) and leave the campaign running. A new ending is save-schema-visible and changes the game's loss model.
- **D2 — May purchased favors swing the Ethics veto?** It changes the documented veto table (`docs/gameplay-complete-guide.md:115-126`) and needs a parity row. Recommendation: yes, one favor, spent, one voter only.
- **D3 — Should provinces be able to leave, given the Divus gate requires all ten allied/subjugated?** Recommendation: yes, but cap `unrest` growth so the gate becomes a *maintenance treadmill* rather than an impossibility; if the captain wants the Divus gate to stay reachable, do not let a revolted province count as permanently lost.
- **D4 — Display-only fog or fog that perturbs `successChance`?** Recommendation: display-only first. Perturbing outcomes needs a determinism story strong enough to survive reload testing.
- **D5 — `feature-overview:28` claims dispositions drive refusals, courtship and volunteers.** Either wire those three (larger: touches `lifeSimEngine` courtship and mission volunteering) or narrow the sentence to the betrayal/denouncement behaviour F3 actually ships. Recommendation: narrow the sentence this sprint, wire the rest later.

---

## State and file map for the synthesis gate

| Finding | New state | Existing fields touched | Surfaces | Effort |
| --- | --- | --- | --- | --- |
| F1 Chancery's Due | `markusDispleasure?: number` | `markusAttention`, `standingMissions`, `dinarii`, `imperialSuspicion`, `autonomousAgents`, `dominance`, `polityChronicle` | `markusTutorEngine`, `strategyEngine`, `imperialMissionEngine`, `saveSystem`, `ImperatorDispositionPanel` | M |
| F2 Markus's verdict | — | `alignment.shadow`, `imperialSuspicion`, `dominance`, `markusDispleasure` | `missionPlannerEngine`, docs | S |
| F3 Betrayal | — | `autonomousAgents[].loyalty`, `dominance`, `dinarii`, `imperialSuspicion`, `polityChronicle` | `npcDisposition`, `strategyEngine`, `feature-overview` | S-M |
| F4 Favors at the ballot | — | `owedFavors`, `ethicalDebt` | `polityEngine`, docs + parity | S |
| F5 Uncertainty channel | — (derived) | `nations[].infiltration/stability/regulatoryGrip/doctrineSpread` | `diplomacyEngine` helper, `WarTableView`, `markusBriefing` | M |
| F6 Provincial unrest | `NationState.unrest?: number` | `nations[].stability/garrisonPower/doctrineSpread`, `imperialSuspicion` | `strategyEngine` (or `diplomacyEngine`), `saveSystem`, `WarTableView`, docs | M |
| F7 Unfired debts | — | `atrocityDebts`, `imperialSuspicion`, `oppositionPower` | `propagandaEngine`, `strategyEngine`, `atrocityDebt.test` | S |
| F8 Suspicion slope | — | `autonomousAgents[].loyalty`, `tradeRoutes[].active`, `ethicalDebt`, `dinarii` | `strategyEngine`, `polityEngine` (veto), `PolityView`, `ImperatorDispositionPanel` | M |
| F9 Faction agency | — | `rivalFactions[].influence`, `imperialSuspicion`, `tradeRoutes[].active`, `autonomousAgents[].loyalty` | `strategyEngine`, `CouncilView` | S-M |

**Patch order if the captain wants the single highest-leverage change first:** F2 + F4 + F7 are pure wiring with no new state (roughly one file each plus a test), and together they turn three dead promises into three live levers. F1 is the thesis fix and should follow immediately; F3, F6, F8, F9 need a per-cycle hook and should each ship with a fixture; F5 is presentation-only and can ride last.

**Working rule for whoever implements this:** the game is satire about a shadow chancery that holds the ledger. The fix is never "make the player suffer more"; it is "make the ledger visible, priced, and collectable" — costs must be legible *before* the choice, and every cost must have a counter-lever the player can afford.
