# 01 — Arena & Spectacle Audit: making a bout feel like a blood-sport show

> **Sprint:** living-arena / *Lex Atlantis: Imperium*
> **Status:** AUDIT COMPLETE — proposal for review (no game source touched)
> **Method:** read-only code audit. Every claim below cites `file:line`. No tests were executed for this document; test *names and assertions* were read to establish the regression surface.
> **Scope:** `CLAUDE.md`, `src/components/CombatArena3D.tsx`, `src/components/scene3d/arenaEnvironment.ts`, `src/game/combatEngine.ts`, `src/game/spectacleInterventions.ts`, `src/game/arenaCircuitEngine.ts`, `src/game/arenaGear.ts`, `src/game/strategyEngine.ts`, `src/game/types.ts`, `src/game/saveSystem.ts`, `src/game/tavernEngine.ts`, `src/game/viceEngine.ts`, `src/game/madchenEngine.ts`, `src/game/imperatorTemperament.ts`, `src/game/audio.ts`, `src/components/BattleSummary.tsx`, `src/components/PolityView.tsx`, `src/App.tsx`, `docs/arena-breeding-gambling.md`, and the arena unit + e2e suites.

---

## 0. One-paragraph verdict

The *rendering* of the arena is already excellent: a procedurally built six-tier amphitheatre with 1,000+ instanced spectators, an eclipsed sky, braziers, banners, a cinematic camera, blood-mist VFX, camera shake, a victory pulse and a working spectacle mode (`combat.spectacle`). What is missing is **showmanship as a system**. The crowd is a picture whose "fervor" is recomputed from four coarse integers and thrown away; the only per-bout persisted crowd number is a campaign-level `ArenaRecord.crowdFervor` that is *written* by settlement but never *felt* by the bout. There is no announcer, no drama curve, no verdict, no ceremony, and the player's only mid-bout verbs are two existing chemical interventions. The bout resolves itself on a 1.7 s metronome and ends on one static sentence. The gap is not assets — it is **state, pacing, voice and reward**.

---

## 1. Current-state inventory

### 1.1 The exact combat lifecycle

| # | Step | Where | Notes |
|---|---|---|---|
| 1 | Player opens **Polity → Arena** | `src/components/PolityView.tsx:4533-4594` | Circuit rank + active Imperator demand are rendered here; the CTA `arena-gladiator-games-btn` is `PolityView.tsx:4588`. |
| 2 | Launch a card | `src/App.tsx:791-822` (`launchCombatMission`, `launchSpectatorArena`), `App.tsx:830-909` (`launchSpectatorBout`), `App.tsx:911-955` (`launchOwnFighterBout`) | Each calls `createCombatEncounter(nation, 'gladiator_games', campaign, { spectator, spectatorBout })`, then `executeNpcAlliesTurn`, then `setCombat` + `setTheater('combat')`. |
| 3 | Encounter construction | `src/game/combatEngine.ts:548-1986` | 6×5 board (`combatEngine.ts:130-131`), 30 terrain tiles (`:354`), opponent card per category (`:952-1400`), fighter deployment (`:1405-1700`), single opening log line (`:1953`), flags `spectator`/`spectatorBout`/`spectacle` (`:1977-1980`). |
| 4 | Mount | `src/App.tsx:2787` → `src/components/CombatArena3D.tsx:824` | `CombatArena3D` builds the stadium (`CombatArena3D.tsx:1053`), the crowd fervor baseline (`:1082`) and the camera preset (`:862`, cinematic for spectacle). |
| 5 | Turn loop | `App.tsx:957-970` (`handleEndCombatTurn` → `executeEnemyTurn` → `executeNpcAlliesTurn`) | For spectacles, **the UI drives this itself** on a timer: `CombatArena3D.tsx:924-937`, 1700 ms per spectacle turn, 1900 ms for retinue-only spectating. |
| 6 | Actions | `combatEngine.ts:2061` (`executeMove`), `:2126` (`executeAbility`), `:2473` (`executeNpcAlliesTurn`), `:2554` (`executeEnemyTurn`), `:2760` (`triggerSwarmOverwatch`) | Every action writes `logs` (max 14), `floatingEffects`, `lastActionSeq` and `lastActionEvents: CombatVisualEvent[]`. |
| 7 | Visuals | `CombatArena3D.tsx:1400-1960` | Events are grouped by `stepIndex` and deferred through the render clock (`:1958`); each kind spawns VFX (hit `:1720-1790`, combo `:1853-1866`, defeat `:1922-1948`). |
| 8 | Bout ends | `combatEngine.ts:2126-2460` / `:2554-2758` set `phase: 'victory' \| 'defeat'` | Auto-play stops because the timer effect requires `phase === 'player'` (`CombatArena3D.tsx:927`). |
| 9 | Result surface | `CombatArena3D.tsx:2502-2530` (spectacle), `:2326-2340` (tactical) | One static `spectacleResultLine` + Imperator mood line + `combat-conclude`. |
| 10 | Outcome build | `src/game/combatEngine.ts:2949-3019` (`buildCombatOutcome`) | Fixed spectacle purses (`BOUT_PURSES`, `:2925`), no combo bonus for cards (`:2961`), circuit bonus only for sovereign cards (`:2987`). |
| 11 | Settlement | `src/game/strategyEngine.ts:2905-2907` → `applyArenaOutcomePost` (`:2984-3040`) → `applyCombatOutcomeBase` (`:3042-3400`) | Circuit advance, fervor/spectacle credit, demand fulfilment, then the lethal card toll. |
| 12 | Return + summary | `src/App.tsx:972-1006` | `handleConcludeCombat` applies the outcome, opens `BattleSummary` (`src/components/BattleSummary.tsx:8-19`), clears combat. |

### 1.2 Every existing spectacle feature

| Feature | Where | What it actually does | What it does **not** do |
|---|---|---|---|
| **Amphitheatrum bowl** | `src/components/scene3d/arenaEnvironment.ts:673-2035` | Steps, arcade, cathedral, gates, banners, braziers, eclipse sky, holo seal. | — (this is the strongest asset in the system). |
| **Instanced crowd** | `arenaEnvironment.ts:1512-1580`, bob at `:1855-1856` | 1,000+ seated silhouettes bobbing per-seat phase; amplitude/speed rise with a 0..1 `crowdFervor` argument. | The crowd never *decides* anything and never *responds* to a specific event — it only bobs faster. No chant, no wave, no boo, no silence. |
| **Crowd fervor (visual)** | Init `CombatArena3D.tsx:1058`, `:1082`; per-hit boost `:1775-1783`; per-combo `:1861`; per-kill `:1928`; decay `:1181-1187`; re-derive `:1350-1362` | A float in `SceneCtx` (`baseFervor` + `fervorBoost`, cap `0.4` boost) recomputed from `combat.spectacle ? 0.85 : 0.45 + combos*0.015 + blood + victory`. | It is **thrown away on unmount**. It never reaches `ArenaRecord`. Formula ignores how the fight *went* (turns, damage, who nearly died). |
| **Crowd fervor (persisted)** | `types.ts:861`, written `strategyEngine.ts:3001`, `:3030`, `arenaCircuitEngine.ts:342`; normalized `arenaCircuitEngine.ts:291`, `saveSystem.ts:1006`; consumed `tavernEngine.ts:44`, `viceEngine.ts:127`, `madchenEngine.ts:106` | A 0-100 campaign popularity meter. On a win: `fervor += 2×combos + 4`; on a demand: ±demand fervor; on an expired demand: −4. | It is disconnected from the bout: a 12-turn near-death nail-biter and a 2-turn squash pay the same +4. It only ever *rises* on victory. `crowdBoredom` and `humiliations` on `ArenaRecord` (`types.ts:866-870`) are **dead**: normalized and typed but never written by any arena path (only `raceEngine.ts:1066-1071` writes the analogous `RaceRecord` fields). |
| **Cinematic camera** | `CombatArena3D.tsx:126-148`, preset state `:862`, apply `:1977-2010`, buttons `:2262-2300` | 4 framings: tactical (fov 46), overhead (46), close (42), cinematic (fov 70, wide bowl + eclipse). | **Camera buttons live inside the non-spectacle top bar** (`:2199` opens `!showSpectacleHeader`, camera block `:2262-2300`). Every spectacle card sets `showSpectacleHeader` (`:2129`, `:2188`), so **the only mode that opens on the cinematic framing cannot switch cameras** — contradicting `docs/arena-breeding-gambling.md:59` ("`Tactical`, `Close` and `Top` remain in the HUD"). There is no automatic drama framing (no push-in, no slow orbit). |
| **Spectacle auto-play** | `CombatArena3D.tsx:924-937` | `setTimeout(onEndTurn, 1700)` while `spectator && phase==='player'`. | No pause, no speed, no "hold the sand", no scene hold. `Space` still fires `handleEndCombatTurn` (`App.tsx:1112-1115`) concurrently with the timer. |
| **Interventions** | `src/game/spectacleInterventions.ts:94-190` (dose), `:192-268` (sabotage); UI `CombatArena3D.tsx:2460-2500`; wiring `App.tsx:1008-1038` | Dose alcohol (25 DA + 1 tavern stock) or Soma/Nectar/Dust (1 vice stock), addiction + overdose risk (`:44-66`); sabotage chemical/alcohol 120 DA, comfort 150 DA, `−Ethics`, `+Suspicion`. Effects mutate `CombatUnit` and push a log line. | Only **two verbs**, both "poison my own / poison theirs". No cooldowns, no once-per-bout limits, no *showmanship* verbs (mercy, spectacle, mob-baiting, hazards), and only clickable in the `phase==='player'` window between 1.7 s timers (`CombatArena3D.tsx:2463`). |
| **Imperator demand / circuit** | `arenaCircuitEngine.ts:53-90` (ranks), `:254-281` (demand generation), `:306-359` (clock), `:371-403` (evaluation); UI `PolityView.tsx:4533-4578` | Ranks at 3/8/15 wins → 10/20/35 % purse. Demand floor capped at 30 (`:267`) because the engine always credits `30 + 8×combos` (`strategyEngine.ts:2996`). | Demands are evaluated **only on victory** (`strategyEngine.ts:3005`), never on *how* you won. A monstrous demand can be satisfied by a clean, merciful win. |
| **Commentary text** | Engine logs only: `combatEngine.ts:2240-2440` ("`X struck Y with Z for 12 DMG`"), enemy `:2670-2690`, opening `:1953`; displayed raw in `CombatArena3D.tsx:2400-2420` (`spectacle-log-entry`) | Teletype of mechanical events. Static per-card bill lines: `SPECTACLE_TITLES` `:2080-2117`, Imperator line `:2138-2143`, crowd bill `:2370-2382`. | No voice, no speaker, no reaction to a *beat* (first blood, near-death, comeback, execution). The bill text is fixed for the whole card. |
| **Intro / result text** | Intro `CombatArena3D.tsx:2165-2171` (2200 ms), overlay `:2384-2398`; result line `:2155-2163`, panel `:2502-2530` | A full-screen card with title + fighter line, then a single verdict sentence and the Imperator's mood line. | The intro does **not** pause auto-play: turn 1 resolves under the title card (timer starts at mount, `:924-937`). The result has no grade, no purse breakdown, no ceremony, no crowd verdict. |
| **VFX / audio** | Blood mist `CombatArena3D.tsx:1757`, sparks `:1749-1755`, shockwaves `:1726-1732`, shake `:1768-1772`, victory pulse `:1935-1942`, stadium pulse `arenaEnvironment.ts:1968-1985`; audio `src/game/audio.ts:61-110` | Good hit/combo/kill grammar. | `CombatArena3D` imports **no audio** (`grep audioEngine src/components/CombatArena3D.tsx` → 0 hits). A spectacle bout is silent except the launch `playSealStamp()` (`App.tsx:809`) and the result `playVictory/playDefeat` (`App.tsx:978-982`). No crowd bed, no roar swell, no execution sting. The victory pulse uses `Math.random()` for its burst (`arenaEnvironment.ts:1974-1982`) — fine for visuals, forbidden for any new *graded* mechanic. |

### 1.3 State & type inventory

| Type | Where | Fields relevant to spectacle |
|---|---|---|
| `CombatState` | `types.ts:1570-1606` | `turn`, `phase`, `units`, `logs` (≤14), `combosTriggered`, `enemiesDefeated`, `lastActionSeq`, `lastActionEvents`, `floatingEffects`, `spectator?`, `spectatorBout?`, `spectacle?`. **No crowd state, no dramatist state, no intervention ledger, no cooldown map.** |
| `SpectatorBout` | `types.ts:1609-1633` | `category` (9 values), `fighter{kind,id,name,heirId?}`, `victim?`. |
| `CombatVisualEvent` | `types.ts:1542-1568` | `kind` (`move/attack/hit/heal/shield/combo/buff/expose/overwatch/stun_recover/defeat`), `damage`, `shieldDamage`, `isFlank`, `isAoE`, `defeated`, `stepIndex`, `seq`. **This is the drama beat stream a barker should read** — structured, not strings. |
| `CombatLogEntry` / `FloatingEffect` | `types.ts:1481-1494` | tone + text only. |
| `CombatOutcome` | built `combatEngine.ts:2949-3019` | `victory`, `missionType`, `turnsTaken`, `combosTriggered`, `enemiesDefeated`, `xpEarned`, `dinariiEarned`, `circuitBonus`, `spectator`, `spectatorBout`. **No `spectacle`, no `grade`, no `crowdPeak`, no `interventions`.** |
| `ArenaRecord` | `types.ts:857-871` | `tournamentsHeld/Won`, `spectacleHigh`, `crowdFervor`, `demandsFulfilled/Failed`, `humiliations?`, `streak?`, `crowdBoredom?` (last two optional, `humiliations`/`crowdBoredom` dead). |

### 1.4 Settlement contract (current numbers)

- Card purse = fixed `BOUT_PURSES` (`combatEngine.ts:2925-2935`); combo bonus suppressed for cards (`:2961`); outcome purse `dinariiEarned` (`:2983-2985`).
- Spectacle credit on victory = `min(100, 30 + 8×combos)`; fervor = `2×combos + 4` (`strategyEngine.ts:2996-2997`).
- Demand floor ≤ 30 by construction (`arenaCircuitEngine.ts:264-267`), evaluated only on victory (`strategyEngine.ts:3005-3036`).
- Circuit: wins 3/8/15 → +10/20/35 % (`arenaCircuitEngine.ts:53-90`), applied to sovereign gladiator purses only (`combatEngine.ts:2987-2996`).
- Card toll table: `strategyEngine.ts:3060-3245`, mirrored in `docs/arena-breeding-gambling.md:61-70` and pinned by `arenaDocParity.test.ts:81-134`.

### 1.5 Test & doc coverage map

| Suite | What it pins (and therefore constrains the redesign) |
|---|---|
| `arenaDocParity.test.ts:81-134` | The six card outcomes table (purse paid/not, Dominance/Ethics/Tyranny/Shadow deltas, circuit win, no `gladiatorWins`). `:126` asserts the purse delta **equals** the fixed purse. |
| `arenaDocParity.test.ts:136-147` | Spectator retinue victory = +2 Dominance, +1 `gladiatorWins`, one circuit win. |
| `arenaDocParity.test.ts:217-225` | Skill-point cadence regex + engine parity. |
| `gladiatorRewards.test.ts:216-240` | A cinematic victory at the **30** spectacle floor fulfils a Beast-Hunt demand; purse math `85 + 120`. |
| `gladiatorRewards.test.ts:135-215` | Lethal own-fighter toll and own-fighter-of-victory toll. |
| `combatEngine.test.ts:147,232,338,420,551,575,653,678,715,737,754,842,868` | Spectator fielding, ridicule opponent cards, Mädchen first kill, own-roster fielding, single-fighter no-swarm rule, poultry card, `BOUT_PURSES`/`BOUT_TITLES` deep-equal, circuit bonus reporting, **fixed purse despite combos** (`:715`), gear application. |
| `combatAnimation.test.ts:42-397` | Deterministic visual events, unique ids, `CombatState` save round-trip with events (`:189`). |
| `spectacleInterventions.test.ts:73-243` | Dose/sabotage costs, addiction, overdose settling, refusals. |
| `arenaCircuitEngine.test.ts:78-312` | Ranks, normalization, demand reachability, expiry, evaluation. |
| e2e | `tests/e2e/app-driver.mjs:636-637` (Polity → Arena → Gladiator Games), `tests/e2e/tier3-combinations.e2e.mjs:527` (spectator button), `:589-591` (ridicule buttons), `tests/e2e/arena-visual-capture.mjs:275-311` (Beast Hunt spectacle frames), `tests/e2e/arena-e2e.json` 5/5 arena tracks green. |
| Docs | `docs/arena-breeding-gambling.md` is an in-game spec ("Docs are gameplay", `CLAUDE.md`): stagecraft `:38`, presentation `:40`, purses `:46-58`, outcomes table `:61-70`, rewards `:74`, demands/ranks `:78-79`, armory `:96-118`. |
| Doc discovery | `src/game/docs.test.ts:8-14` walks **only** `docs/*.md` (non-recursive), so this plan file under `docs/plans/living-arena/` is not exposed as a Codex guide and does not need a `DOCUMENTATION.md` row. Any *new top-level* guide would. |

---

## 2. Player-experience walkthrough — what a bout actually feels like today

**T+0 · The Arena hub.** You see "Arena Circuit · Ludi Infima" and a demand card (`PolityView.tsx:4533-4578`). Eleven launch buttons (`:4588-4838`). Each card promises "LETHAL" and a purse. Nothing tells you what a *good show* is worth.

**T+0.5 s · Launch.** The screen goes full-bleed (`CombatArena3D.tsx:2180-2186`, `fixed inset-0 z-[70]`), the cinematic camera sits low and wide (fov 70, `:139-147`), and a title card fills the screen for 2.2 s (`:2165-2171`, `:2384-2398`).

**T+1.7 s · First exchange, under the title card.** The auto-play timer has already fired (`:924-937`): the enemy phase resolves while the title card is still up. The crowd bobs; blood mists if the hit is in a spectacle (`:1757`); the camera shakes unless reduced motion (`:1768`). You have not read the bill yet.

**T+2.2 s · The bill clears.** One fixed crowd line and one fixed Imperator line sit over the sand (`:2370-2382`). Bottom-left, five raw engine logs tick past: `T1 [Fighter] struck [Lion] with Gladius for 12 DMG` (`:2400-2420`). No one is speaking. Nothing recognises that this was a first blood.

**T+3.4 s, T+5.1 s, T+6.8 s · Turns pass.** Each turn: 1.7 s, then `onEndTurn`. Between them, six small buttons (`:2460-2500`) are live only while `phase === 'player'`. You can dose your fighter or sabotage the opponent. If you click, the timer restarts (because `onEndTurn` identity changes with `combat`, `App.tsx:957`), so the click buys you another 1.7 s — unintentionally, the only "pause" in the game.

**Mid-bout · What you cannot do.** Pause. Change camera (the buttons are hidden — see §1.2). Slow down. Call the crowd. Throw a beast in. Show mercy. Bet. Skip. Rewatch. Save the moment. The tactical grid, ability dock, unit cards, attack preview, AP pips and combo banner are all hidden (`:2351`, `:2570`, `:2340`) — correct — but nothing show-biz replaces them.

**T+9 s · The sand settles.** `phase` flips; auto-play stops. One sentence: "The crowd roars — blood has been paid, and the Imperator is satisfied." (`:2155-2159`). The Imperator's mood line repeats from the bill. The button says "The Crowd Roars — Return to the Arena" (`:2520-2528`).

**T+10 s · Settlement.** `handleConcludeCombat` (`App.tsx:972-1006`) applies the outcome and shows the **generic battle** modal: XP / Denarii / Level / SP / AP (`BattleSummary.tsx:22-66`, wired `App.tsx:995-1003`). For a spectacle card XP is 0 and level doesn't move (`combatEngine.ts:2983`), so the modal is a sad empty rectangle. No grade. No purse breakdown. No crowd verdict. No fame. No ceremony.

**Afterwards · The world forgets.** `arenaRecord.crowdFervor` moved by a formula you never saw (`strategyEngine.ts:2997`). `spectacleHigh` may have risen. Nothing in the hub says "your last card was magnificent" or "the mob is bored of safe victories" — `crowdBoredom` is never written for the arena at all. The only visible consequence is the tavern/vice income drift (`tavernEngine.ts:44`, `viceEngine.ts:127`).

**Where it is static, quiet, or un-interactive:**
1. **Static:** the bill (fixed text for 10+ turns), the result (one sentence), the verdict (none).
2. **Quiet:** no announcer, no crowd voice, no audio inside the arena component at all.
3. **Un-interactive:** two verbs, gated to a 1.7 s window; no pacing controls; no camera in the only cinematic mode; the first beat happens behind the title card.
4. **Unrewarded:** the show's quality does not change the purse, fame, or the Imperator's read beyond a 30 + 8×combo scalar.
5. **Forgettable:** the bout leaves no recap, no named rival, no story.

---

## 3. Top 8 fun gaps (ranked by player impact / effort / regression risk)

| # | Gap | Player impact | Effort | Regression risk | Evidence |
|---|---|---|---|---|---|
| **G1** | **No voice: no barker, no crowd reaction.** Nothing *names* what happened. | Very high — this is the single biggest "feels like a show" lever. | Low (pure text derivation from `lastActionEvents`, no state mutation) | Very low (additive UI; engine logs untouched) | `types.ts:1542-1568` gives structured beats; UI shows raw logs `CombatArena3D.tsx:2400-2420`; fixed bill `:2080-2117`; zero announcer anywhere (`grep barker\|praeco\|announcer` → 0). |
| **G2** | **No live crowd state with consequences.** Fervor is a 4-float visual formula written from `combos/spectacle/phase`; boredom and bloodlust don't exist per bout. | Very high — the crowd is the antagonist/ally of a blood sport. | Medium (pure derivation + a meter; mechanical channel can be gated) | Low if the crowd stays *derived* (no new persisted combat field, no damage math) | Visual fervor computed `CombatArena3D.tsx:1355-1361`, boosted `:1775-1783`, discarded on unmount; persisted fervor written `strategyEngine.ts:2996-3002`; `arenaRecord.crowdBoredom` typed `types.ts:870`, normalized `arenaCircuitEngine.ts:296`, **never written**. |
| **G3** | **No post-bout spectacle grade → purse/fame/ceremony.** The only grade is `30 + 8×combos`. | High — the reward moment is the emotional payoff. | Medium (new pure grade fn + settlement hook + verdict panel) | **Medium-high** — touches purses and demand evaluation, pinned by doc parity | `strategyEngine.ts:2996-3002`, `combatEngine.ts:2949-3019`, table `docs/arena-breeding-gambling.md:61-70`, tests `arenaDocParity.test.ts:81-134`, `gladiatorRewards.test.ts:216-240`. |
| **G4** | **Only two intervention verbs, and no costs/cooldowns.** Both are "chemical"; the *showman* verbs (mercy, hazard, mob) are absent. | High — interventions are the player's hand on the sand. | Medium (extend `spectacleInterventions.ts`, add UI) | Low-medium (pure `(campaign, combat)` pattern already proven) | `spectacleInterventions.ts:94-268`, UI `CombatArena3D.tsx:2460-2500`, tests `spectacleInterventions.test.ts:73-243`. |
| **G5** | **No finisher/kill drama and no pacing control.** Kills are a 680 ms collapse + a pulse; no camera beat, no hold. | High — the kill *is* the product. | Low-medium (camera beat + hold; reduced-motion fallback) | Medium (timers/auto-play, e2e timeouts, reduced motion) | Collapse `CombatArena3D.tsx:1156-1160`, defeat VFX `:1922-1948`, no hold in `:924-937`; `prefersReducedMotion()` used `:1055,1125,1768,1863,1958`. |
| **G6** | **Spectacle HUD hides the camera controls (and docs claim otherwise).** | Medium — the cinematic framing is the show, and you're stuck in one shot. | Trivial (move the camera bar into the spectacle header) | Very low | `:2199` gates the top bar; camera block `:2262-2300`; `showSpectacleHeader` true for every card `:2129,2188`; doc claim `docs/arena-breeding-gambling.md:59`. |
| **G7** | **The title card eats the first exchange; no pause/speed.** | Medium — the opening is the most cinematic moment and it's spent behind a curtain. | Low (gate the timer on intro/`paused`) | Low-medium (timer semantics; `Space` also end-turns at `App.tsx:1112`) | Intro `CombatArena3D.tsx:2165-2171`; timer `:924-937`; `Space` binding `App.tsx:1112-1115`. |
| **G8** | **No memory: no recap, no named rival, no chain into the world.** | Medium — the sprint's "world alive" goal wants bout consequences. | Medium-high (new `lastBout` record + hub surface + chains) | Medium (save shape, hub UI, demand/fervor coupling) | No `lastBout` in `CampaignState`; hub shows only aggregate rank/demand `PolityView.tsx:4533-4578`; settlement is a terminal `markusBriefing` string (`strategyEngine.ts:3160-3245`). |

> Scoring note: **G1 + G2 + G3 + G6 + G7** are all additive and share one new pure module, which is why the MVP cut in §5 is built around them. G3's risk is manageable because `CombatOutcome` is *transient* (never serialized), so a new optional field is save-inert.

---

## 4. Feature proposals (ranked)

> Shared conventions: every proposal is deterministic (hash-derived, never `Math.random()`), pure over `(campaign, combat, options)`, adds only **optional** fields, and keeps the legacy numbers as a floor so docs/tests can be updated deliberately rather than broken.

### P1 — *The Barker's Box*: a living commentary voice (covers the required "barker/announcer" theme)

**Player fantasy.** A praeco with a cracked brass horn narrates your card: he names the first blood, sneers at a lull, screams a near-death, and sells the execution before it lands. The mob answers him.

**Mechanics.**
- Derive **beats** from the existing structured event stream, not from log strings:
  `card_open` (turn 1), `first_blood` (first hit with `damage>0`), `big_hit` (`damage ≥ 20` or flank/AoE), `combo`, `near_death` (a unit crosses below 25 % HP), `comeback` (player unit healed/shielded while below 40 %), `lull` (turn with no damaging event), `kill` (`defeated`), `finisher` (kill on a unit already below 20 %), `mercy`/`mercy_refused` (P4), `card_close`.
- Speaker rotation: `praeco` (the barker), `crowd` (chant/boo), `imperator` (mood-coloured, reuse `getImperatorMood` `imperatorTemperament.ts:19-23`).
- Deterministic line selection: pick from a pool with `hashString(`${card}|${beat.kind}|${beat.seq}`)` (same helper already imported by `spectacleInterventions.ts:18`). No RNG.
- Cooldown per beat kind (e.g. `lull` at most once per 2 turns) so the feed breathes.

**State shape.** None added to `CombatState`. The feed is a pure projection of `(combat, campaign, interventionLedger)`.

**Pure API** (`src/game/arenaBarker.ts`):
```ts
export type BarkerSpeaker = 'praeco' | 'crowd' | 'imperator';
export type BarkerBeatKind =
  | 'card_open' | 'first_blood' | 'big_hit' | 'combo' | 'near_death'
  | 'comeback' | 'lull' | 'kill' | 'finisher' | 'mercy' | 'mercy_refused' | 'card_close';
export interface BarkerBeat { id: string; turn: number; seq: number; kind: BarkerBeatKind; speaker: BarkerSpeaker; text: string; priority: number; }
export function deriveBoutBeats(state: CombatState, opts?: { card?: SpectatorBout; interventions?: string[] }): BarkerBeat[];
export function barkerLines(state: CombatState, campaign: CampaignState, opts?: { card?: SpectatorBout; interventions?: string[]; maxLines?: number }): BarkerBeat[];
```
`id` is stable (`barker_${turn}_${seq}_${kind}`) so React keys and tests are deterministic.

**UI changes.** A "Barker's Box" panel over the sand (right side or bottom-right), speaker-coloured, max 4 lines, `data-testid="barker-line"` + `data-beat={kind}` + `data-speaker={speaker}`. The raw engine log becomes a collapsed "Chronicle" toggle. Keep `spectacle-log-entry` in the DOM (hidden) so any existing e2e selector survives — or update the one e2e test that reads it (`arena-visual-capture.mjs:52-60` reads buttons only; no test reads `spectacle-log-entry` directly, but `tier*` tests read the arena DOM broadly — verify).

**Save compat.** Zero. Nothing new is persisted.

**Unit tests** (`src/game/arenaBarker.test.ts`): first-blood fires once; a lull is emitted for a damage-free turn; `kill` precedes `card_close`; line choice is byte-identical across two runs and across `structuredClone`; `maxLines` truncates by priority; a legacy `CombatState` without `lastActionEvents` yields an empty feed and never throws.

**Docs impact.** `docs/arena-breeding-gambling.md` §II.1 "Battle Presentation" — add a sentence naming the praeco and the beat set. No numbers change, so doc parity is untouched.

**Files.** NEW `src/game/arenaBarker.ts`, NEW `src/game/arenaBarker.test.ts`, EDIT `src/components/CombatArena3D.tsx` (panel), EDIT `docs/arena-breeding-gambling.md`.

**Must not break.** Engine logs and their cap of 14 (`combatEngine.ts:2447`); `combatAnimation.test.ts` event invariants (read-only consumer); spectacle layout at 360 px min height (`CombatArena3D.tsx:2356`); reduced motion (text-only, no animation needed).

---

### P2 — *The Mob Has a Mood*: per-bout crowd state with mechanical feedback (required "live crowd" theme)

**Player fantasy.** You are not fighting the lion; you are fighting the mob's attention. Play safe and they go quiet, then hostile. Bleed early and they're yours — until they're bored of it.

**Mechanics.** Three counters, 0-100:
- **Fervor** — rises on damage, blood, combos, kills, spectacle gear tags, interventions; decays every turn.
- **Boredom** — rises when a turn passes with no damage, when the same unit is hit repeatedly, when a card stalls past turn 6; falls on novelty (first combo, first kill, a finisher).
- **Bloodlust** — a latched high-water mark that rises on kills/near-deaths and only falls on mercy (P4).
- Derived per render from `(combat, interventionLedger, card)`, or accumulated in an optional field if we want mid-bout feedback.

**Mechanical feedback (two channels, both safe):**
1. **Settlement channel (default, MVP-safe):** the bout's *peak* crowd state and final verdict feed P3's grade → fervor/fame/ceremony. No combat math changes.
2. **Bout channel (phase 2, gated):** at most one deterministic boon/penalty per bout, expressed as an *intervention* (already the safe pattern): "the mob throws laurels" (`+1 AP once`, fervor ≥ 80), "the mob turns" (`−2 attack` until next turn, boredom ≥ 70, bloodlust < 30). Costs/cooldowns come from P4's ledger, not from a multiplier inside `computeAttackPreview`.

> Explicit non-goal: do **not** put a crowd multiplier inside `computeAttackPreview` (`combatEngine.ts:269-320`) or `executeAbility` damage math. That would break exact damage assertions (`combatEngine.test.ts:31-114`, `balanceTuning.test.ts`) and the "deterministic, save-safe" contract.

**State shape.** Optional, never required:
```ts
export interface BoutCrowd { fervor: number; boredom: number; bloodlust: number; peakFervor: number; verdict: 'baying'|'restless'|'sated'|'bored'; }
// CombatState.crowd?: BoutCrowd          (optional; absent ⇒ derived on the fly)
// CombatOutcome.crowd?: BoutCrowd        (transient, never saved)
```

**Pure API** (`src/game/crowdMoodEngine.ts`):
```ts
export const INITIAL_CROWD: BoutCrowd;
export function createCrowd(card?: SpectatorBout, mood?: ImperatorMood): BoutCrowd;
export function stepCrowd(crowd: BoutCrowd, state: CombatState, opts?: { card?: SpectatorBout; interventions?: string[] }): BoutCrowd;
export function deriveCrowd(state: CombatState, opts?: { card?: SpectatorBout; interventions?: string[] }): BoutCrowd; // stateless fold from turn 1
export function crowdVerdict(crowd: BoutCrowd): { label: string; line: string; fervorDelta: number };
```
All integer-ish arithmetic, clamped, hash-free (pure accumulation) → trivially deterministic.

**UI.** A three-bar "crowd meter" under the spectacle bill (fervor amber, boredom grey, bloodlust red), with the verdict word and a one-line mob quote; `data-testid="crowd-meter"` + `data-fervor` / `data-boredom` / `data-bloodlust`. Drive `stadium.setCrowdFervor()` from the meter (`arenaEnvironment.ts:42`) instead of the current ad-hoc float (`CombatArena3D.tsx:1355-1361`) so the picture and the number finally agree.

**Save compat.** `campaign.arenaRecord.crowdBoredom` already exists and is normalized (`arenaCircuitEngine.ts:296`, `saveSystem.ts:1006`); settlement can finally write it. `CombatState.crowd` is optional; `saveSystem.isValidCombatState` (`saveSystem.ts:113-124`) only checks width/height/turn/tiles/units/logs, so an extra field is tolerated, and every reader must use `?? deriveCrowd(...)`.

**Unit tests** (`src/game/crowdMoodEngine.test.ts`): fervor rises on hit and decays on a lull; boredom rises on a damage-free turn and falls on a kill; bloodlust latches; `deriveCrowd` equals the incremental fold at every turn; clamps at 0/100; old save without `crowd` derives identically.

**Docs impact.** `docs/arena-breeding-gambling.md` §II.1 and §II.2 — document the three counters, the verdict bands, and that boredom is the *arena* analogue of the race's `crowdBoredom` (§VII.2 `docs/arena-breeding-gambling.md:233`). Document `arenaRecord.crowdBoredom` semantics (currently undocumented because unused).

**Files.** NEW `src/game/crowdMoodEngine.ts`, NEW `src/game/crowdMoodEngine.test.ts`, EDIT `src/game/types.ts` (optional `BoutCrowd`, `CombatState.crowd?`, `CombatOutcome.crowd?`), EDIT `src/components/CombatArena3D.tsx` (meter + drive stadium), EDIT `src/game/strategyEngine.ts` (write `crowdBoredom`, consume `outcome.crowd`), EDIT `docs/arena-breeding-gambling.md`.

**Must not break.** `arenaCircuitEngine.normalizeArenaRecord` return type `Required<ArenaRecord>` (`arenaCircuitEngine.ts:284-298`) — a new optional field must be added there or the type breaks; `arenaCircuitEngine.test.ts:91-96` asserts specific counters (not deep-equality), so additive fields are safe. Visual fervor must remain in `[0,1]` for `arenaEnvironment.ts:1963`.

---

### P3 — *The Verdict*: post-bout spectacle grade → purse, fame & ceremony (required "grade → purse/fame/ceremony" theme)

**Player fantasy.** The editor of the games does not pay you for winning; he pays you for *a card worth remembering*. A squash is booed and underpaid. A blood-soaked comeback with an execution is a *munus* the city will quote for cycles.

**Mechanics.**
```
spectacle = clamp( max(legacy, weighted), 0, 100 )
legacy   = 30 + 8 × combosTriggered            // never regress the demand floor
weighted = 20
         + min(25, enemiesDefeated × 10)
         + min(20, peakFervor / 5)
         + min(15, bloodlust / 6)
         + min(10, interventionCount × 2)
         + (gradeGearSpectacle ? 8 : 0)         // arenaGear spectacleBonus, see arenaGear.ts
         + (finisher ? 6 : 0)
         − (turnsTaken > 12 ? 6 : 0)            // a stalling card is boring
```
- Grades and purse multipliers, applied **on top of** the fixed `BOUT_PURSES`:
  `damnatio` (0-39) ×1.00 · `mediocre` (40-59) ×1.10 · `good` (60-79) ×1.20 · `magnificent` (80-91) ×1.28 · `legendary` (92-100) ×1.35.
  Cap the total bonus at +35 % (`BOUT_PURSES` 60-200 → at most +70 DA) so it cannot out-earn the circuit.
- **Fame**: new optional `ArenaRecord.arenaFame?: number` (0-100), `+2/+4/+6/+8/+10` by grade; displayed in the hub. Fame is the long-horizon "the city knows your games" stat that the world-alive systems can later consume (envoy/court flavour, demand difficulty).
- **Ceremony**: the verdict panel names the grade, the purse multiplier, the fervor/fame delta, and one Imperator line chosen by `getImperatorMood` × grade (a sadistic throne loves a `legendary` but sneers at `damnatio`; a benevolent throne is *disgusted* by a legendary bloodbath — the existing mood pattern from `raceEngine.ts:1034-1047`).
- **Demand evaluation**: pass `Math.max(legacy, weighted)` into `evaluateArenaDemand` (`arenaCircuitEngine.ts:371`) so the documented ≤30 floor (`arenaCircuitEngine.ts:264-267`, `docs/arena-breeding-gambling.md:79`) stays satisfiable and `gladiatorRewards.test.ts:216-240` keeps passing.

**State shape.** `CombatOutcome.spectacle?: number`, `CombatOutcome.crowd?: BoutCrowd`, `CombatOutcome.grade?: SpectacleGrade` (all transient). `ArenaRecord.arenaFame?: number` (persisted, normalized).

**Pure API** (`src/game/spectacleGrade.ts`):
```ts
export type SpectacleGradeId = 'damnatio' | 'mediocre' | 'good' | 'magnificent' | 'legendary';
export interface SpectacleGrade {
  spectacle: number; grade: SpectacleGradeId; label: string; latinLabel: string;
  purseMultiplier: number; bonusDinarii: number; fervorDelta: number; fameDelta: number;
  verdict: string; imperatorLine: string;
}
export function gradeBout(state: CombatState, campaign: CampaignState, opts?: { card?: SpectatorBout; interventions?: string[]; crowd?: BoutCrowd }): SpectacleGrade;
export function gradeForSpectacle(spectacle: number): Pick<SpectacleGrade, 'grade'|'label'|'latinLabel'|'purseMultiplier'>;
```
One function used by **both** the UI panel and settlement — the numbers on screen are the numbers paid.

**UI.** Replace the one-line result (`CombatArena3D.tsx:2502-2530`) with a verdict card: grade seal, spectacle bar 0-100, purse `BASE ×1.28 = +52 DA`, fervor/fame deltas, Imperator line, then `combat-conclude`. `data-testid="spectacle-verdict"`, `data-grade`, `data-spectacle`.

**Save compat.** `arenaFame` optional; add to `ArenaRecord` and `normalizeArenaRecord`; `saveSystem.ts:1006` already routes through it. Old saves read `arenaFame = 0`. `CombatOutcome` is never persisted (`handleConcludeCombat` discards it, `App.tsx:972-1006`).

**Unit tests** (`src/game/spectacleGrade.test.ts`): grade bands at boundaries 39/40/59/60/79/80/91/92; `max(legacy, weighted)` never returns < 30 on a victory; purse multiplier caps at 1.35; fame deltas clamp; identical output twice; a synthetic `CombatOutcome` **without** `spectacle` pays the legacy fixed purse exactly (protects `arenaDocParity.test.ts:126`).

**Docs impact.** `docs/arena-breeding-gambling.md:61-70` — the "Purse" column becomes "paid × grade multiplier (×1.00-1.35)" and add a grade table; `:74` standard rewards note; `:79` demand paragraph mentions the grade floor. `DOCUMENTATION.md` completeness table unaffected (no new page). Then extend `arenaDocParity.test.ts` with the grade table (implementer's call, see §6).

**Files.** NEW `src/game/spectacleGrade.ts`, NEW `src/game/spectacleGrade.test.ts`, EDIT `src/game/types.ts`, EDIT `src/game/combatEngine.ts` (`buildCombatOutcome` copies `state`-independent? no — App attaches grade), EDIT `src/game/strategyEngine.ts` (`applyArenaOutcomePost` consumes `outcome.spectacle/grade/crowd`, pays bonus, writes fame/boredom), EDIT `src/game/arenaCircuitEngine.ts` (`arenaFame` normalization), EDIT `src/components/CombatArena3D.tsx` (verdict card), EDIT `src/App.tsx` (compute grade once, attach to outcome, pass to arena), EDIT `docs/arena-breeding-gambling.md`, EDIT `src/game/arenaDocParity.test.ts` (new grade rows).

**Must not break.** Every row of the Card Outcomes table (`docs/arena-breeding-gambling.md:61-70`); `gladiatorRewards.test.ts:216-240` (demand floor); `combatEngine.test.ts:715` (a spectacle card pays its fixed purse *even when combos detonate* — the bonus must be grade-only and 0 for a no-grade fixture, or that test must be deliberately updated); the "no sovereign XP/loot/materials on a card" rules (`strategyEngine.ts:3050-3054`).

---

### P4 — *The Sovereign's Hand*: three new interventions with costs & cooldowns (required "≥3 interventions" theme)

**Player fantasy.** You are not a spectator. You are the editor of the games, and the sand is your stage: you can throw a beast in, buy the mob, oil the boards, and at the end, thumbs.

**Three new verbs** (all follow the proven `(campaign, combat) → {campaign, combat, ok, message}` shape of `spectacleInterventions.ts:94-268`):

1. **`spectacleUnleashBeast(campaign, combat, 'wolf'|'lion'|'chimera')`** — *180/220/300 DA + `+3` Imperial Suspicion + `−4` Ethics.* Spawns a hostile `CombatUnit` on an open enemy-adjacent tile (reuse the opponent card builders `combatEngine.ts:952-1400`), with `roleTag: 'Unleashed Arena Beast'`. Once per bout. Requires a tamed beast in the pens **or** pays 1.5× to "buy from the vivarium". Adds `+12` fervor and `+8` spectacle.
2. **`spectacleBuyMob(campaign, combat, 'laurels'|'chant')`** — *150/250 DA.* `laurels` = `+18` fervor, `+4` ethics (the crowd's favour is a currency), once per bout; `chant` = the crowd chants the house name: `+1 AP` to the fighter next turn (expressed as `+1` current `ap`, clamped to `maxAp`), once per bout, `+2` suspicion (the throne hears a rival chant). Cooldown: 2 turns.
3. **`spectacleVerdict(campaign, combat, 'spare'|'slay')`** — the thumbs, **only** when `phase === 'victory'` (the opponent is down, the card hasn't settled):
   - `slay`: `+14` fervor, `+6` bloodlust, `−6` Ethics, `+3` Tyranny, `+1` fame-worthy spectacle (`+6`), a `finisher` beat, and the body queues for the Libitinarius (`recordRemains`, pattern at `strategyEngine.ts:3120-3145`).
   - `spare`: `−10` fervor, `+4` Ethics, `−2` Dominance, `−4` suspicion (the mob respects mercy — or the throne does), **unless** the Imperator is sadistic (`getImperatorMood === 'sadistic'`), in which case `−6` suspicion is *not* granted and the verdict line is a threat.
   - Once per bout; mutually exclusive; the choice is recorded and feeds P3's grade.

**Costs/cooldowns model.**
```ts
export interface SpectacleInterventionEntry { kind: string; turn: number; cost: number; message: string; }
// CombatState.spectacleCooldowns?: Record<string, number>   // kind -> earliest turn it may repeat
// CombatState.spectacleLedger?: SpectacleInterventionEntry[] // max 12, drives the barker/grade
```
Both optional. Every function checks `state.spectacleCooldowns?.[kind] ?? 0 <= state.turn` and returns `{ok:false}` with a deterministic message otherwise. `spectacleDose`/`spectacleSabotage` gain the same ledger push (no behaviour change to their numbers).

**Pure API** (extend `src/game/spectacleInterventions.ts`, keep existing exports untouched):
```ts
export function spectacleUnleashBeast(campaign, combat, beast: 'wolf'|'lion'|'chimera'): SpectacleInterventionResult;
export function spectacleBuyMob(campaign, combat, kind: 'laurels'|'chant'): SpectacleInterventionResult;
export function spectacleVerdict(campaign, combat, choice: 'spare'|'slay'): SpectacleInterventionResult;
export function interventionCooldownReady(combat: CombatState, kind: string): boolean;
```

**UI.** Expand the intervention dock (`CombatArena3D.tsx:2460-2500`) into three labelled rows: *Dose own · Sabotage theirs · **Shape the show*** (unleash / buy mob / verdict). Buttons disabled with the reason in `title` when unaffordable, on cooldown, or wrong phase. Test ids: `spectacle-unleash-wolf|lion|chimera`, `spectacle-mob-laurels|chant`, `spectacle-verdict-spare|slay`. Show the cost on each button (currently users cannot see that sabotage costs 120 DA until it fails).

**Save compat.** All new combat fields optional; the campaign-side consequences use existing fields (`dinarii`, `ethicalScore`, `imperialSuspicion`, `alignment`, `remains`). Old saves simply have no ledger.

**Unit tests** (extend `spectacleInterventions.test.ts`): each verb's cost/refusal paths; cooldown refuses a second call on the same turn and allows it at turn+3; `verdict` refuses before victory and after settle; `spare` under a sadistic Imperator gives no suspicion relief; `unleash` places a hostile unit with `faction:'enemy'` and unique id (no collision with `enemy_bout_*`); `chant` clamps AP at `maxAp`; ledger capped at 12 and ordered newest-first.

**Docs impact.** `docs/arena-breeding-gambling.md:59` (the sovereign's hand paragraph) — new paragraph + a table of the six verbs with costs/cooldowns/suspicion, matching §VII.2's sabotage table style (`:236`). `DOCUMENTATION.md` unaffected.

**Files.** EDIT `src/game/spectacleInterventions.ts`, EDIT `src/game/types.ts`, EDIT `src/components/CombatArena3D.tsx`, EDIT `src/App.tsx` (three handlers), EDIT `src/game/spectacleInterventions.test.ts`, EDIT `docs/arena-breeding-gambling.md`.

**Must not break.** `spectacleDose`'s "a lethal hot dose ends the card immediately" (`spectacleInterventions.ts:178-186`, test `:160`); sabotage target selection must stay "first *living* enemy" (`:200-203`) or the UI label `spectacleSabotageTargetName` (`CombatArena3D.tsx:2150-2154`) lies; verdict must not touch `combat.phase` (settlement reads it at `App.tsx:974-1006`); the card toll table must not move (doc parity).

---

### P5 — *Mors*: finisher/kill cinematic with a reduced-motion fallback (required "finisher cinematic" theme)

**Player fantasy.** The killing blow is the product. Time sags, the camera commits, the mob's roar cuts to a single horn, and the body stays on the sand.

**Mechanics.**
- Engine: when a `hit` event also carries `defeated: true`, append a `finisher` **event** (a new `CombatVisualEventKind` member, or reuse `defeat` with `label: 'finisher'` — recommend reusing `defeat` plus `label`, to avoid widening a union that `combatAnimation.test.ts:68-130` enumerates).
- UI director (inside `CombatArena3D`):
  1. Hold the sand: a `sceneHoldUntil` timestamp that gates the auto-play timer (`:924-937`) and ignores `Space`-driven end-turn for the hold duration — the current effect needs an explicit `canAutoAdvance` predicate.
  2. Camera beat: dolly from the current preset toward the victim over 500 ms, fov → 34, then a 900 ms hold, then return to the prior preset. Only when `!prefersReducedMotion()` and `!isSoftwareGl`.
  3. Crowd beat: `triggerVictoryPulse()` (`arenaEnvironment.ts:1968`) + `setCrowdFervor(1)` + a 1.2 s blood-mist burst at the body + banner "MORS" (font-display, tracking-widest).
  4. Audio (new): `audioEngine.playCrowdRoar()` + `playExecutionSting()` added to `src/game/audio.ts` (procedural, like `playComboDetonation` `:80-85`), muted by the existing mute toggle. `CombatArena3D` currently imports no audio — this is a new import, keep it out of the render loop (call once per event).
- **Reduced-motion fallback:** skip camera dolly and shake; keep the text banner + a static blood burst of half size for 600 ms; no hold (auto-play continues immediately). **Software-WebGL fallback:** skip the camera dolly (a re-render cost), keep text + pulse.

**State shape.** `SceneCtx` gains `holdUntil` and `priorCamera` (already has `desiredCamPos/desiredTarget/desiredFov/cameraAnimating`, `CombatArena3D.tsx:97-104`). No persisted state.

**Pure API.** A small pure helper in `src/game/arenaDrama.ts`: `finisherMoments(state: CombatState): Array<{ unitId: string; kind: 'kill'|'execution'; at: number }>` so tests can pin beat detection without a DOM; the *timing* stays in the component.

**UI.** Banner `data-testid="finisher-banner"`, `data-victim`. Keep `combat-conclude` reachable within 2 s of the bout ending (e2e waits on it — `tier3-combinations.e2e.mjs:552-566`); the hold must never exceed 1.6 s.

**Save compat.** None (transient). If a `finisher` event kind is added to the union, `saveSystem.isValidCombatState` still passes (it doesn't validate event kinds) and `combatAnimation.test.ts` only asserts kinds it explicitly produces.

**Unit tests.** `arenaDrama.test.ts`: a killing blow yields exactly one `execution` moment; two kills in one AoE yield two; no finisher on a non-lethal `hit`; deterministic ordering by `seq/stepIndex`.

**Docs impact.** `docs/arena-breeding-gambling.md:40` (Battle Presentation) — one sentence on the finisher beat + the reduced-motion fallback. No numbers.

**Files.** NEW `src/game/arenaDrama.ts`, NEW `src/game/arenaDrama.test.ts`, EDIT `src/components/CombatArena3D.tsx`, EDIT `src/game/audio.ts` (two procedural cues), EDIT `docs/arena-breeding-gambling.md`.

**Must not break.** `prefersReducedMotion()` contract (used at `CombatArena3D.tsx:1055,1125,1768,1863,1958`) and the software-WebGL path (`detectSoftwareWebGL` `:966`, low-fidelity stadium `arenaEnvironment.ts:677-679`); the `defeat` VFX block (`:1922-1948`) and its `deathPulseUnits` de-dupe; the "dead actor is removed after 680 ms unless spectacle" rule (`:1156-1160`) — a spectacle must keep the body.

---

### P6 — *Show Controls*: camera, pause and speed parity in spectacle mode (cheap, fixes a doc lie)

**Player fantasy.** You are the editor of the games; you choose the shot.

**Mechanics.**
- Move the camera preset bar into the spectacle header (LIVE row, `CombatArena3D.tsx:2188-2211`) so `Tactical / Close / Top / Cinematic` are available in the only mode with the cinematic framing. (The docs already promise this at `docs/arena-breeding-gambling.md:59`.)
- Add **Pause / Resume** and **1× / 2×** to the header. Pause freezes the auto-play timer; 2× halves the 1700 ms beat. Persist the choice in `localStorage` only (no campaign state).
- Gate the auto-play timer on `!paused && !introVisible && phase === 'player'` so the title card no longer eats the first exchange.
- Show a "hold" affordance (`H`) that restarts the current beat's timer once per turn.

**State shape.** Local React state only (`paused`, `speed`, derived from `localStorage`).

**Pure API.** None needed; if speed is later persisted, `src/game/arenaPrefs.ts` with `readArenaPrefs()/writeArenaPrefs()`.

**UI.** `data-testid="spectacle-pause"`, `spectacle-speed`, `camera-preset-<id>`. Keep the existing tactical camera block for non-spectacle bouts (extract a small `CameraPresetBar` inside the same file rather than duplicating markup).

**Save compat.** None.

**Unit tests.** E2E: in a Beast Hunt spectacle, assert the camera buttons exist (`arena-visual-capture.mjs:275-311` already drives the spectacle; extend it). Jest-level: none (pure UI).

**Docs impact.** `docs/arena-breeding-gambling.md:59` — the claim becomes true; mention pause/speed.

**Files.** EDIT `src/components/CombatArena3D.tsx`, EDIT `docs/arena-breeding-gambling.md`, EDIT `tests/e2e/arena-visual-capture.mjs` (optional assertion).

**Must not break.** The spectator auto-play contract (a card must still resolve without input); `Space` end-turn (`App.tsx:1112-1115`) must not fight a paused state; reduced motion.

---

### P7 — *The Morning After*: a bout ledger that chains into the world (deferred; the "world alive" bridge)

**Player fantasy.** The city talks about your games for cycles. A named rival murmillo wants a rematch. The tavern fills. The Imperator's next demand quotes your last card.

**Mechanics.**
- `CampaignState.lastArenaBout?: { cycle, card, fighterName, grade, spectacle, verdict, purse, fame, rivalName?, died?: boolean }` — one record, normalized on load.
- Hub card under the circuit panel (`PolityView.tsx:4533-4578`): "Last card: *Ludi Monstrorum* — MAGNIFICENT (87) · +52 DA · the mob is still chanting."
- Chains (each optional, deterministic): `crowdFervor` feeds tavern/vice (already true, `tavernEngine.ts:44`, `viceEngine.ts:127`); a `legendary` card raises the next demand's `minSpectacle` cap by +5 (still ≤ 35 and still satisfiable because grade now clears 30 by a margin); a named rival is generated from `hashString(card|cycle)` and appears in the next demand flavour text; a killed own fighter already queues remains (`strategyEngine.ts:3060-3180`) — surface it in the recap.
- **Do not** add betting here (see Appendix A).

**State shape.** `lastArenaBout` (optional), `arenaFame` (P3), `arenaRecord.crowdBoredom` (P2).

**Pure API** (`src/game/arenaLedger.ts`): `recordBout(campaign, outcome, grade): CampaignState`, `lastBoutSummary(campaign): ArenaBoutSummary | null`, `rivalForBout(cycle, card): string`.

**UI.** Hub recap card; Codex cross-reference. `data-testid="arena-last-bout"`.

**Save compat.** Follow the `normalizeCampaign` per-field pattern (`saveSystem.ts:995-1012`) — add a `lastArenaBout` normalizer that returns `null` for a malformed record.

**Unit tests.** `arenaLedger.test.ts`: record survives a save round-trip; malformed record normalizes to `null`; rival name is stable; a legendary card raises the next demand cap by exactly 5 and not above the satisfiable bound.

**Docs impact.** `docs/arena-breeding-gambling.md` §II.2 — a "The city remembers" paragraph. This is the proposal that most touches the sprint's world-alive goal and should be sequenced **after** P1-P3 land, so the recap quotes numbers that already exist.

**Files.** NEW `src/game/arenaLedger.ts`, NEW `src/game/arenaLedger.test.ts`, EDIT `src/game/types.ts`, EDIT `src/game/saveSystem.ts`, EDIT `src/game/strategyEngine.ts`, EDIT `src/components/PolityView.tsx`, EDIT `docs/arena-breeding-gambling.md`.

**Must not break.** Save repair (`saveSystem.ts:1380-1400`), demand reachability (`arenaCircuitEngine.test.ts:172-207`), the settlement terminal `markusBriefing` strings (tests assert some of them, e.g. `gladiatorRewards.test.ts`), and the hub's existing testids used by e2e (`arena-spectator-btn`, `arena-bout-*`, `arena-own-bout-*`).

---

### Ranked summary

| Rank | Proposal | Impact | Effort | Regression risk | MVP? |
|---|---|---|---|---|---|
| 1 | **P1 Barker's Box** | Very high | Low | Very low | ✅ |
| 2 | **P2 The Mob Has a Mood** | Very high | Medium | Low (if derived) | ✅ (derived lite) |
| 3 | **P3 The Verdict** | High | Medium | Medium-high (purse/doc parity) | ✅ (via optional `outcome.spectacle`) |
| 4 | **P6 Show Controls** | Medium | Trivial | Very low | ✅ |
| 5 | **P5 Mors finisher** | High | Low-medium | Medium (timers/reduced motion) | Phase 2 |
| 6 | **P4 Sovereign's Hand (3 verbs)** | High | Medium | Low-medium | Phase 2 |
| 7 | **P7 Morning After** | Medium-high (world-alive) | Medium-high | Medium | Phase 3 |

---

## 5. Recommended MVP for one implementer session

### 5.1 Codename: **"The Barker's Box"** — one vertical slice that makes a single bout *feel* like a show

**Scope (in):**
1. **P1** full: `arenaBarker.ts` + barker panel + Chronicle collapse.
2. **P2 lite**: `crowdMoodEngine.ts` *derived* crowd (fervor/boredom/bloodlust + verdict), meter UI, and the stadium driven from it. No combat-math channel.
3. **P3 core**: `spectacleGrade.ts` + verdict card + settlement consuming `outcome.spectacle`/`outcome.crowd` + `arenaFame` + `arenaRecord.crowdBoredom` write. Grade bonus capped at +35 %.
4. **P6**: camera presets moved into the spectacle header, pause/resume, 1×/2×, and the intro no longer eats the first beat.

**Scope (out, explicitly):** P4's new verbs, P5's finisher cinematic/audio, P7's ledger, any betting, any crowd damage multiplier, any change to `computeAttackPreview`, any new top-level doc page.

**Why this cut:** it is the smallest set that changes all five felt dimensions (voice, crowd, reward, control, pacing) with **one new engine module family + two new pure modules**, no combat-math edits, and a compatibility trick (optional `CombatOutcome.spectacle`) that keeps every existing parity test green.

### 5.2 File ownership

| File | Owner session | Change |
|---|---|---|
| `src/game/arenaBarker.ts` | **NEW** | beat derivation + deterministic line pools |
| `src/game/crowdMoodEngine.ts` | **NEW** | crowd fold, clamps, verdict bands |
| `src/game/spectacleGrade.ts` | **NEW** | grade bands, purse multiplier, fame/fervor deltas, `gradeForSpectacle` |
| `src/game/arenaBarker.test.ts` | **NEW** | barker determinism |
| `src/game/crowdMoodEngine.test.ts` | **NEW** | fold == derive, clamps |
| `src/game/spectacleGrade.test.ts` | **NEW** | bands, cap, legacy fallback |
| `src/game/types.ts` | integrator | `BoutCrowd`, `SpectacleGrade`, `CombatOutcome.spectacle/crowd/grade`, `ArenaRecord.arenaFame?`, `CombatState.crowd?` (all optional) |
| `src/game/strategyEngine.ts` | integrator | `applyArenaOutcomePost` consumes the new fields; writes `arenaFame`, `crowdBoredom`; keeps `markusBriefing` strings intact |
| `src/game/arenaCircuitEngine.ts` | integrator | `arenaFame` in `normalizeArenaRecord` |
| `src/components/CombatArena3D.tsx` | UI | barker panel, crowd meter, verdict card, camera/pause/speed header, intro gating |
| `src/App.tsx` | integrator | compute grade once (memo), pass `grade` to `CombatArena3D`, attach `spectacle/crowd/grade` to the outcome |
| `docs/arena-breeding-gambling.md` | docs | barker paragraph, crowd counters + `crowdBoredom`, grade table, demand floor note, camera claim fix |
| `src/game/arenaDocParity.test.ts` | tests | add grade-table parity rows (only after the doc edit) |

Disjoint scopes: the three new engine files + their tests are independent of `CombatArena3D.tsx`; the integrator touches `types.ts`/`strategyEngine.ts`/`App.tsx`; UI touches only the component. No two writers share a file.

### 5.3 Integration contract (what the integrator must wire)

**Props added to `CombatArena3D` (`CombatArena3D.tsx:48-62`):**
```ts
/** One grade computed by App; null for non-arena combat. Single source of truth for the verdict card and settlement. */
grade?: SpectacleGrade | null;
/** Interventions already applied this bout, newest first — drives the barker/grade. */
spectacleLedger?: SpectacleInterventionEntry[];
```
**Callbacks unchanged.** `onConcludeCombat` keeps its zero-arg signature (`:57`); the integrator attaches the grade in `handleConcludeCombat` (`App.tsx:972-1006`):
```ts
const outcome = buildCombatOutcome(combat, campaign);
const graded = combat.missionType === 'gladiator_games' && grade ? { ...outcome, spectacle: grade.spectacle, crowd, grade } : outcome;
let next = applyCombatOutcome(campaign, graded);
```
**Settlement contract (`strategyEngine.ts:2984-3040`):**
```ts
const legacy = Math.min(100, 30 + (outcome.combosTriggered ?? 0) * 8);
const spectacle = clamp(outcome.spectacle ?? legacy, 0, 100);
const displaySpectacle = Math.max(legacy, spectacle);          // demand floor never regresses
// purse: only if outcome.grade exists (legacy fixtures pay exactly BOUT_PURSES)
const bonus = outcome.grade ? Math.round(outcome.dinariiEarned * (outcome.grade.purseMultiplier - 1)) : 0;
// fervor: outcome.crowd ? +grade.fervorDelta : legacy (2*combos + 4)
```
**Hard rules for the contract:**
- `buildCombatOutcome` (`combatEngine.ts:2949`) stays **untouched**; grading is attached in `App`, so no engine purist API changes and no test churn.
- Grade must be computed **once** in `App` (a `useMemo` over `combat`, `campaign`, `spectacleLedger`) and passed down — never recomputed in the component from different inputs, or the panel would disagree with the purse.
- `spectacleLedger` is App state (`useState<SpectacleInterventionEntry[]>([])`), pushed by `handleSpectacleDose`/`handleSpectacleSabotage` (`App.tsx:1008-1038`) and reset on `launchSpectatorBout`/`launchOwnFighterBout`. Not persisted (a reload mid-bout loses the ledger; the graded number then falls back to the legacy formula — acceptable, document it).

### 5.4 Verification for the implementer

```
./node_modules/.bin/tsx --test src/game/arenaBarker.test.ts src/game/crowdMoodEngine.test.ts src/game/spectacleGrade.test.ts
npm test
npm run lint
node tests/e2e/run-e2e.mjs --tier=1 --filter="Gladiator|Arena"
node tests/e2e/arena-visual-capture.mjs --swiftshader   # spectacle frames still non-blank
```
Acceptance: a Beast Hunt spectacle shows a barker line per beat, a moving crowd meter that matches the stadium, a verdict card naming a grade, and a purse that equals `BOUT_PURSES × multiplier` (within the +35 % cap); pause/camera work; a save taken mid-bout reloads and still resolves.

---

## 6. "Do not break" list

| # | Invariant | Why it matters | How the proposals respect it |
|---|---|---|---|
| 1 | **Lethality of spectacle cards.** A loss removes the fighter; remains queue for the Libitinarius; the six-outcome toll is fixed. | The whole dark-comedy design and doc parity rest on it. | Settlement changes are *additive* (bonus purse/fame/fervor only); no proposal touches `applyCombatOutcomeBase` spectator branches (`strategyEngine.ts:3060-3245`) or the toll table (`docs/arena-breeding-gambling.md:61-70`). P4's `verdict` only *adds* a remains record and never changes who died. |
| 2 | **Arena doc parity numbers.** Purses `:46-58`, outcomes `:61-70`, rewards `:74`, ranks 3/8/15 & 10/20/35 % `:79`, demand floor ≤30 `:79`, armory `:100-118`. | Docs are gameplay; `arenaDocParity.test.ts` reads the markdown. | P3 changes the doc *and* the test in the same change; the `CombatOutcome.spectacle` field is optional so `arenaDocParity.test.ts:126` and `gladiatorRewards.test.ts:216-240` keep passing with their synthetic outcomes. Grade uses `max(legacy, weighted)` so the 30 floor is never lost. |
| 3 | **Determinism.** Every settlement and every beat must be reproducible from state; no `Math.random()` in any graded path. | Sprint contract; save/replay; tests. | All new engine functions are pure folds/hash lookups (`hashString`, the shared helper already used at `spectacleInterventions.ts:18`). `Math.random()` remains only in the stadium's cosmetic burst (`arenaEnvironment.ts:1974-1982`) and existing audio jitter (`audio.ts:62,67`), neither of which feeds a number. |
| 4 | **Save safety.** Old/partial saves must load; mid-combat saves must resume. | `saveSystem.ts:1380-1400`; `combatAnimation.test.ts:189-226`. | Every new field is optional, defaulted by `??`, and validated where the loader already normalizes (`arenaRecord` at `saveSystem.ts:1006`, campaign fields at `:995-1012`). `CombatState` additions are tolerated by `isValidCombatState` (`:113-124`). `CombatOutcome` is never serialized. |
| 5 | **Software-WebGL throttling.** `--swiftshader` runs must stay stable; low-fidelity stadium halves arches/crowd/shadow (`arenaEnvironment.ts:677-679, 1063, 1219, 1524, 1558, 1645`). | CI/e2e GPU-less machines; the arena visual capture suite. | No new geometry per spectator, no new lights, no post-processing. Crowd meter/barker are DOM only. P5's camera dolly is skipped on `isSoftwareGl` (`CombatArena3D.tsx:966`). |
| 6 | **`prefersReducedMotion()`.** All camera shake, deferred beats and stadium motion honor it. | Accessibility + the existing test suite. | P5 defines an explicit reduced-motion fallback (no dolly, no shake, short text banner); P1/P2/P3/P6 are DOM/CSS and use `motion-safe:` classes as the existing `LIVE` badge does (`CombatArena3D.tsx:2210`). |
| 7 | **Spectator auto-play must never require input.** A card resolves on its own. | Documented behaviour (`docs/arena-breeding-gambling.md:45-59`) and e2e. | Pause defaults to *running*; the timer predicate adds `!paused && !intro` but the card still advances unattended. |
| 8 | **Existing testids.** `combat-arena-3d`, `combat-conclude`, `spectacle-dose-*`, `spectacle-log-entry`, `arena-*` buttons. | e2e selectors. | Keep every current testid; add new ones. If the raw log is collapsed, keep it mounted (hidden) or update the capture script deliberately. |

---

## 7. Open questions for the designer (with recommended defaults)

| # | Question | Recommended default |
|---|---|---|
| Q1 | Should crowd fervor ever change **combat damage**, or stay on settlement/visuals? | **Stay off damage in the MVP.** Add one deterministic, intervention-shaped boon later (P2 phase 2). Damage multipliers break exact-value tests and the balance-tuning suite. |
| Q2 | Should the grade multiplier apply to **all** cards (ridicule included) or only "own fighter"/sovereign cards? | **All cards, capped +35 %.** A ridicule card is still a show; the mob pays for the spectacle, not the victim's worth. It also keeps one formula. |
| Q3 | Is `arenaFame` a new meter or should it reuse `crowdFervor`? | **New, 0-100, optional.** Fervor is fickle/publicity; fame is durable/reputation. They diverge exactly when the story is interesting (a legendary card that disgusts a benevolent throne). |
| Q4 | Does `spare` earn suspicion relief, or cost it? | **Earn a little relief under a non-sadistic throne; under a sadistic one, spare costs fervor and earns nothing.** Mercy should be a *bet on the throne's mood*, which is already modelled (`imperatorTemperament.ts:19-23`). |
| Q5 | How loud is the barker — every beat or a curated feed? | **Curated: max 4 visible lines, one line per beat kind per 2 turns, priority-sorted, `lull` only after 2 quiet turns.** A wall of text kills the show. |
| Q6 | Pause/2× — do we save the preference? | **Yes, `localStorage` only** (never campaign state). Default 1×, default running. |
| Q7 | Should the verdict card appear *before* conclude (dramatic) or in `BattleSummary` (after)? | **Before conclude in the arena**, and keep `BattleSummary` untouched (its props are shared with war missions). Settlement must then match the displayed numbers — hence the single-computation contract in §5.3. |
| Q8 | Do we ever let the mob **kill** the player's fighter outside the existing card rules (e.g. boredom → thumbs down)? | **No.** Lethality stays exactly where it is (card outcome rules). New deaths must go through `recordRemains` and the toll table. |

---

## Appendix A — Proposals considered and rejected

1. **Betting on arena bouts (win/spectacle/last-man markets).** Rejected for this sprint. The *Ludi Cursus* already owns the betting surface (`raceEngine.ts:1021-1130`, §VII.2 `docs/arena-breeding-gambling.md:221-236`) with odds, live markets and settlement pinned by doc-parity tests. Duplicating it in the arena would double the finance/save surface for a feature the races already deliver, and "no betting-created debt" (`docs/arena-breeding-gambling.md:128`) makes it a careful economy change, not a spectacle change. **Revisit after P3/P7 with a shared `wagerEngine`.**
2. **Putting a crowd multiplier inside `computeAttackPreview` / `executeAbility`.** Rejected outright. `computeAttackPreview` (`combatEngine.ts:269-320`) is asserted by exact-value tests (`combatEngine.test.ts:31-114`, `balanceTuning.test.ts`) and is the tactical trust anchor. The crowd must influence *consequences*, never hidden damage.
3. **Real-time action combat for the kill cam (free camera + slow-mo + manual finisher).** Rejected: new input model, new determinism risk, new e2e surface, and it contradicts the documented "3D Turn-Based AP" contract (`docs/arena-breeding-gambling.md:15`). The finisher is a *directed beat* on the existing turn engine.
4. **Rewriting engine logs into the barker (replacing `CombatLogEntry.text`).** Rejected: logs are asserted in tests, quoted in docs, and shared with tactical (non-spectacle) combat. The barker is a **second, additive** projection; the raw log stays as the Chronicle.
5. **Adding the barker/grade to `CombatState` and persisting it.** Rejected for the MVP: `CombatState` is saved verbatim and only minimally validated (`saveSystem.ts:113-124, 1380`), so every new required field is a corruption vector. Derived projections + optional transient outcome fields are strictly safer, and the ledger can move into `CombatState` later if a resume-mid-beat requirement appears.

---

## Appendix B — Current constants quick reference

| Constant | Value | Source |
|---|---|---|
| Card purses | monstrum 180 · asyli 110 · captivi 200 · unterkind 60 · poultry 120 · venatio 140 · child 90 · spouse 160 · slave 80 | `combatEngine.ts:2925-2935` |
| Sovereign gladiator purse | `230 + 35×combos + commissionedBonus` (+ circuit %) | `combatEngine.ts:2983-2996`, `docs/arena-breeding-gambling.md:74` |
| Card combo bonus | **0** (fixed purse) | `combatEngine.ts:2961` |
| Spectacle credit | `min(100, 30 + 8×combos)` | `strategyEngine.ts:2996` |
| Fervor credit | `2×combos + 4` (victory) | `strategyEngine.ts:2997` |
| Demand floor | `≤ 30` | `arenaCircuitEngine.ts:264-267` |
| Circuit ranks | 0 / 3 / 8 / 15 wins → 0 / 10 / 20 / 35 % | `arenaCircuitEngine.ts:53-90` |
| Auto-play beat | 1700 ms spectacle · 1900 ms retinue | `CombatArena3D.tsx:930-936` |
| Intro card | 2200 ms | `CombatArena3D.tsx:2169` |
| Dose costs | alcohol 25 DA + 1 tavern stock; soma/nectar/dust 1 vice stock | `spectacleInterventions.ts:113-140` |
| Overdose base risk | dust 30 · soma 18 · nectar 12 · alcohol 6 (+ addiction ×0.1) | `spectacleInterventions.ts:52-66` |
| Sabotage costs | chemical/alcohol 120 DA · comfort 150 DA | `spectacleInterventions.ts:204` |
| Stadium fervor | spectacle 0.85 · tactical 0.45 (+0.015/combo, cap +0.09, +0.05 blood, +0.08 victory) | `CombatArena3D.tsx:1355-1361` |
| Fervor boost cap / decay | +0.40 · −0.45/s | `CombatArena3D.tsx:1183`, `:1775` |
| Camera FOVs | tactical 46 · overhead 46 · close 42 · cinematic 70 | `CombatArena3D.tsx:126-150` |
| Crowd instances | 1,000+ (seats), thinned on software GL | `arenaEnvironment.ts:1512-1580` |
