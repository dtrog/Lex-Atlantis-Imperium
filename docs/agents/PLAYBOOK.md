# PLAYBOOK — Lex Atlantis: Imperium Council Review

> 17 specialists: programmer, historian, legal-expert, mathematician, psychologist, strategist,
> geopoliticist, criminals, game-tester, graphics-designer, gameplay-optimizer,
> sadistic-player, benevolent-player, red-team, wicked-mind, ordinary-mind, peaceful-mind.
> Plus the lead (integration).
>
> Every finding below is grounded in `file:line` read from the live tree. The council's claims
> were independently re-verified by `red-team` (35 claims checked, 25 accurate, 1 wrong).
>
> Companion reports: `docs/agents/<role>.md`.

---

## 0. The one-sentence verdict

**The game's systems are presentational in the places that matter: they generate numbers and
text, but rarely bind, gate, or threaten the player — and where a rule does bind, one line
usually neutralises it. The cheapest high-leverage change is almost always *deleting that
line* or *making an existing number cost something*, not adding a new system.**

Red-team correction: the strong form ("everything is presentational") is **overstated**. The
weak form ("systems rarely bind") is confirmed. One real loss condition survives and was
missed by seven of the experts (see §2.1).

---

## 1. The three headline numbers

| Metric | Before | After (this run) | Source |
|---|---|---|---|
| Idle 12 cycles — dominance | 18 → **86** (win meter saturates) | 18 → **41**, dominance-100 now unreachable by idling | strategist → gameplay-optimizer |
| Fiscus growth over 40 idle cycles | **+5,038 DA** (double integrator) | **+1,970 DA** (upkeep = 50 % receipts + 0.2·dom + 25·occ + 1·corridor) | mathematician → gameplay-optimizer |
| Maxed 45-corridor trade network | **+6,019 DA/cycle forever** (payback 0.82 cycles) | **~540–599 DA/cycle** (payback 3.2 cycles) | mathematician → gameplay-optimizer |

Two free infinite loops are closed:
- dictate → repeal → re-dictate: was **+3 dominance/click at zero cost**; now peaks at 21, ends
  at 18, costs **−1,500 DA** (`strategyEngine.ts`, `financeEngine.ts`).
- sleeper activate+instruct: was **+5 dominance/click with no cost/cooldown**; now **2 ops/cell,
  +10 max, 40 DA/op, burns below 30 loyalty** (`loyalty` is now the finite-use counter).

---

## 2. Verified defect register

### 2.1 The surviving loss condition (red-team, missed by everyone else)
Combat defeat ends the run **regardless of dominance**: `applyCombatOutcome` writes
`endingReached = 'codex_infamiae_exile'` at `ethicalDebt ≥ 24` (`strategyEngine.ts:2780`) with
no dominance check — unlike `evaluateEnding`'s `< 85` gate (`:157-168`). So the strategist's
headline claim ("evil's only loss condition is switched off above dominance 85") is **false as
stated**. The real loss path is *combat + debt*, and it should be made legible to the player.

### 2.2 P0 — the constitution binds no one

| Defect | Evidence |
|---|---|
| Imperator short-circuits every gated action (`isImperator ||`) | `actionGating.ts:58-60` |
| §0.1 makes the sovereign's will supreme law | `optimizedCodex.ts:213` |
| Emergency power is a purchasable do-anything statute (`law_lex_ultima`, 260 DA) | `optimizedCodex.ts:239`, `data.ts:1162-1178` |
| `draftImperialLaw` has no office check; UI gates on affordability only | `strategyEngine.ts:2441-2448`, `CouncilView.tsx:1233-1237` |
| No statute can be repealed | `strategyEngine.ts:2470` (append-only) |
| All 3 Judges can veto and the rewrite still lands; Apply is always enabled; `passed` is display-only | `worldArchitect.ts:162`, `CodexView.tsx:846-858`, `server.ts:1740-1745` |
| `requiresBftQuorum` read nowhere | `swarmEngine.ts:820` |
| Ethics/Justiciar vote hard-codes `const ok = true`; veto text is dead code; `maxEthicalDebt` never read | `polityEngine.ts:1397`, `:1407`, `types.ts:856` |
| No due process: `AccusationStatus = 'pending'\\|'exiled'\\|'executed'` — no "innocent" | `types.ts:322`; confess-or-punished `strategyEngine.ts:1255-1330` |
| Corruption is a scalar: embezzlement = Debt +1, no suspicion; bribery pays +220 DA, zero debt | `financeEngine.ts:92-110`, `data.ts:1201-1208` |

### 2.3 P0 — the accountability channel is overwritten (cheapest fix in the repo)
`oppositionPower` is **overwritten every cycle** (`strategyEngine.ts:3151`), `ethicalDebt` is
clamped/confessed down, and `imperialSuspicion` is the only non-overwritten accumulator.
**Deleting one overwrite** is the cheapest "make consequences bite" fix — no new system needed.

### 2.4 P0 — rewards are client-authoritative
`applyTortureAct` receives the **grade object from the browser** (`App.tsx:1437-1466`). Prompt
tuning can never gate a reward; the client can forge it. Grading must be recomputed server-side
or sanity-clamped.

### 2.5 P0 — war is free
Route blocking is `hostileA && hostileB` (`strategyEngine.ts:3019`), so a route survives if only
one end is hostile. `evaluateEnding` has no geopolitical loss condition (`:157-168`). Alliances
are purchases, not relationships: 150 DA flat / 90 with moral affinity (`benevolenceEngine.ts:147`);
you may declare war on an ally (`:505`) and slave-raid one (`:1644`), while covert sabotage *does*
respect the pact (`diplomacyEngine.ts:376/404/438`) — inverted logic.

### 2.6 P0 — morality is a toggle, not a choice
- Wickedness is a **keyword-count pay multiplier** with no failure, no cooldown and no intel
  reliability term (`tortureEngine.ts:169-192`, `:80-93`), so the game rewards the "torture
  works" myth its own Codex denies (`feature-overview-good-and-evil.md:249`).
- `makeExample` selects `TORTURE_TECHNIQUES[length-1]` — now the *weakest* technique
  (`tortureEngine.ts:104`).
- Virtue is **free and farmable**: `abolishEugenics` (+12) and `democratizeSociety` (+10) have no
  cost, no cooldown and no re-application guard (`benevolenceEngine.ts:14-58`) — you can reach
  `ethicalScore` +100 for free.
- The asylum's **"Rehabilitate" button calls `onTortureInmate`** (`PolityView.tsx:1060`) while
  the real `onRehabilitateInmate` is passed from `App.tsx:1573` and **never invoked**.
- Killing a *pet* costs the family `childrenHappy −25` (`familyRelationships.ts:298-300`);
  terminating your own child costs the family nothing (`eugenicsEngine.ts:79-99`).

### 2.7 P1/P2 — underworld & geography
- Vice is a **money printer**: buy 5 Soma −90, sell 5 +144 (+54/click, price never moves,
  `viceEngine.ts:208`; buttons side by side `HouseholdHubPanel.tsx:67-68`); `extort` pays +115 DA
  unconditionally (`lifeSimEngine.ts:566-575`); heat self-resets (`viceEngine.ts:154-161`), the
  promised "regulator raid" doesn't exist, bribe is 200 DA flat (`:424-437`).
- Selling family adds coin but never reduces `personalDebt` (`familySale.ts:10-40`) while interest
  compounds 5 %/cycle.
- `mapX/mapY` are consumed only by JSX (`WarTableView.tsx:257-282`); `lat/lng` only feeds an LLM
  prompt. Geography never constrains tactics — two hardcoded terrains by mission type
  (`combatEngine.ts:350-375`).
- `server.ts:1003` (mirrored `:769`/`:980`) hardcodes **six** nation ids while data/docs have ten.

### 2.8 Design (not defect) findings
- The Roman layer is Principate *furniture*, not Republican *machinery*: `consul`, `tribunus`,
  `comitia`, `intercessio` appear nowhere; the throne's only prerequisite is the secret police
  (`custos_umbrae`, `polityEngine.ts:397,715`) — the one route history says was fatal.
- Munera are modelled as profit (`arenaTournamentEngine.ts:2`) though they were a ruinous liturgy.
- Torture rewards are graded by keyword count, not consequence (`tortureEngine.ts:169-192`).

---

## 3. Shipped fixes (this run)

### 3.1 Programmer — 7 fixes, 15 tests
1. `saveSystem.ts`: repairs legacy saves (missing `stats`, `imperatorWickedness`, `culturaeEntries`,
   null/NaN core numbers); relaxed validator for backfilled collections; corrupt archive falls
   back to the v1 mirror.
2. `saveSystem.ts`: autosave no longer mirrors into the legacy v1 key — **2 writes/~185 KB → 1
   write/~93 KB** per save; stale mirror reclaimed.
3. `strategyEngine.ts`: `clamp()` contains `NaN`/non-number instead of poisoning state.
4. `llmFailoverRouter.ts`: `redactLlmSecrets()` scrubs `sk-…` / `AIza…` / Bearer / `api_key=`
   from tracker + client-facing errors.
5. `propagandaEngine.ts`: propaganda/Zersetzung logs capped at 40 newest.
6. `server.ts` + new `singleFlightCache.ts`: `/api/geopolitics-news/auto` bounded 24-entry
   single-flight cache — no unbounded Map growth, no duplicate billed LLM calls.
7. New `disposeSceneResources.ts` wired into 6 3D views — disposes scene geometry/material/texture,
   not just rigs/renderer.

### 3.2 Lead — autosave P1
`App.tsx`: autosave was synchronous on **every** campaign/combat/theater change and silently
swallowed quota failures. Now debounced 700 ms, flushed on `pagehide`/tab-hide so the last edit
isn't lost, and quota failures raise a visible toast.

### 3.3 Gameplay-optimizer — balance, constants only
Idle dominance 86→41; dominance-100-by-16 → idle drift stalls at 75; treasury growth +567→+177
(12 cycles) and +5,038→+1,970 (40 cycles); maxed corridor network 6,019→~570 DA/cycle (payback
0.82→3.2 cycles); dictate loop costs −1,500 DA; sleeper loop capped at 2 ops/cell. No new meters,
no `types.ts` change. Asserted in `src/game/balanceTuning.test.ts`.

### 3.4 Graphics-designer — a11y & tokens
Global `:focus-visible` ring (`#7CE0C9`, **12.65:1**) for ~501 native controls; 14 semantic token
aliases + structure tokens + `color-scheme: dark`; **11 AA contrast repairs** (e.g. 3.03→6.17,
3.57→6.53); combat log `role="log" aria-live="polite"`; tile aria-labels now state
selected/reachable/attackable instead of colour-only; global `prefers-reduced-motion` guard;
tokenized scrollbar; one real 3D `CanvasTexture` leak disposed (`CombatArena3D.tsx`).

### 3.5 Game-tester — QA, save-schema migration, 9 fixes
`SAVE_SCHEMA_VERSION=3` with an ordered `migrateSave(raw, fromVersion)` chain (v1 bare campaign →
v2 envelope → v3) and an exhaustive `normalizeCampaign` registry typed
`Record<keyof CampaignState, …>` — all 120 fields backfilled with compile-time completeness.
Future-version saves are rejected with a clear message and preserved verbatim; corrupt archives and
per-slot isolation handled; persisted key names/JSON shape unchanged. `saveSystem.test.ts` 7→20
tests. Nine further bugs fixed (permanent corrupt authority grants; free household choices when
broke; tavern/vice "nonexistent spouse → slave" fallthrough + failed pour crediting the till; NaN
trade quantities poisoning the treasury; affinity clamped 0..100 → −100..100 (×2); duplicate
incident ids; NaN `savedAt`). Six out-of-scope defects left with repros in the report. Coverage
**55/62 modules = 88.7 %** (only `culturaeEngine` is untested logic).

---

## 4. The morality axis — good ⇄ evil

Both players independently found the same failure from opposite ends: **cost is cosmetic.**
Wickedness is a pay multiplier; virtue is a free toggle. The council's fix is symmetric.

### 4.1 The unifying mechanic: deferred consequence
| Pole | Mechanic | How it works |
|---|---|---|
| Evil | **Debitum Cruentum** — the atrocity-debt queue (`settleAtrocityDebt`, new `src/game/atrocityDebt.ts`) | No cruel act pays instantly; each writes a due-dated debt that cashes in **next cycle** as a typed reprisal (family silence, faction retaliation, inspector file, praetorian watch). |
| Good | **Recurring maintenance obligation** | Good acts (aqueduct, school, dole) become a **standing charge** every cycle; stop paying and it flips into an `oppositionPower` spike. |

Both convert cost from a one-time number into a *deferred, felt* consequence — the exact
"make it bite" thesis, expressed at both moral poles.

### 4.2 Top actions to ship first
**Evil (sadistic-player):**
1. `Debitum Cruentum` — the deferred-consequence queue.
2. Reliability term on torture intel — coercive techniques can yield *false* intel that later
   raises `oppositionPower`; kills the "torture works" myth.
3. Fix `makeExample` (weakest→strongest technique) + family grief on `terminateUnfitHeir` /
   `enslaveUnfitHeir` so killing your children costs your dynasty.

**Good (benevolent-player):**
1. `Iudicium Militum` — war-crimes tribunal for your **own** officers (`tryOwnOfficers()`,
   `benevolenceEngine.ts`, gated `imperator`). Cost: −12 dominance, +14 opposition, a
   Praetorian-backlash faction; **+14 ethical**.
2. `Amnestia` — pardon political prisoners. Cost: −6 dominance, +8 opposition, a pardoned rival
   returns to `rivalFactions`; **+8 ethical**.
3. `Cura Mentis` — wire the asylum button to the existing `onRehabilitateInmate` (fixing the
   "Rehabilitate = torture" bug), wrap `rehabilitateInmate` with an 80 DA cost + relapse risk;
   **+6 ethical**.

All actions price to the single `MoralCompass` (`src/game/morality.ts`, −100 … +100), so the two
catalogues are interchangeable and balanceable against each other.

### 4.3 The fiction boundary (psychologist's gate)
The dark path must stay *legible fiction with cost*, never operational uplift. The psychologist
flagged four current drifts, each fixable in one line: OSS sabotage called a "verbatim
reimplementation" (`feature-overview-good-and-evil.md:93,257`, `propagandaEngine.ts:67`); the
torture-works payout; a private Drive path shipped in the Codex (`server.ts:559-588`); and
`docs/torturer-role.md` lacking the fiction header every other dark doc has.

---

## 4b. Behaviour tier — NPC & Imperator minds

Three mind-architects (`wicked-mind`, `ordinary-mind`, `peaceful-mind`) expanded gameplay AND
modelled NPC/Imperator behaviour. They converge on the same thesis, now at the *character* level:
**behaviour is over-built as verbs and under-built as reaction, memory, and deferred cost — and
the median human is structurally impossible.**

### One-line verdicts
| Flavour | Verdict |
|---|---|
| **Wicked** | Evil is over-built as *verbs*, under-built as *reaction/memory/deferred cost*. `roleAlignment` is assigned (`polityEngine.ts:824,1948`) and never read; the audience prompt and its fallback ignore `imperatorWickedness`; torture intel is always fully valid. |
| **Ordinary** | The middle isn't under-designed, it's **impossible**: `AutonomousAgent` has no fear/resentment; `loyalty` only feeds combat; incidents are seeded from `cycle`, never governance (`authorityLifeEngine.ts:60,65`); `stateControl` is written but never read (`propagandaEngine.ts:314`); `Operative.loyalty` is written once and never read (`operativeEngine.ts:61`). |
| **Peaceful** | Peace is "the interval between wars": no code **writes** `'neutral'` stance (`types.ts:43` is data-only); all 8 threat approaches and 5 mission types are war-shaped; `moralStance` has one consumer — an alliance discount; `imperatorWickedness` is read at 6 sites, none conducting peace. |

### The structural defect they all point at (P1): the temperament ratchet
`stepImperatorTemperament` (`imperatorTemperament.ts:42-60`) has **four positive drift terms**
(hostile nations ×1.5, opposition +2, suspicion +1, Markus +0.5) and **one negative term capped at
−2** that only fires at near-max virtue. A neutral player drifts toward sadism by default (~+6/cycle
median, crossing "sadistic" ~cycle 8 with zero input). Fix: a **two-directional homeostat** so
`imperatorWickedness` can return to the middle.

### Imperator behaviour models
- **Wicked** — state machine: `Gratified → Indulgent → Suspicious → Purge → Isolation →
  (Apotheosis | Collapse)`, guarded on suspicion/wickedness/faith, with voice registers from a new
  `throneRegister()`.
- **Ordinary** — the Imperator is *a situation, not a personality*: auctoritas, grip, solvency,
  obligations. Cruelty is a *derivative of pressure*, and recovery must be as cheap and
  self-interested as degradation.
- **Peaceful** — a conciliator converts *position into relationship* (spending dominance/treasure/
  time for cheaper, stabler, revocable power), and is destroyed when predators read patience as
  missing teeth — the new **Naïveté axis**.

### NPC archetype highlights (3 of 8–14 each)
| Flavour | Archetypes |
|---|---|
| Wicked | **Aulus Blandus** (sycophant — defects when fear drops); **Orsus Vane** (paranoid spymaster — defection takes a whole swarm + its memory); **Livia "the Denominator"** (denouncer — cites the player's own Deeds Ledger). |
| Ordinary | **Numerius Tappo** (clerk — skims the tax roll, 8 % leak); **Marcia** (reluctant informer — the only way `stateControl` finally binds); **Aelia** (grieving parent — unbuyable, the spark of a riot). |
| Peaceful | **Aurelia Concordia** (mediator — at disillusion 100 becomes "Aurelia the Accuser"); **Tiro Aqua** (cistern-keeper — civic works as a standing charge); **Cassia Veritas** (reformist — betrayed, becomes an unbuyable martyr faction). |

### Unified model to implement
A **six-axis disposition** (fear, loyalty, ambition, cruelty, piety, greed + naïveté for peace)
with reaction matrices, applied as a coercive pass over the 21 existing citizens; plus the
**Fides trust ledger** (`predatorRead`) so mercy is read by predators as a wager, not a badge.

### Top ships (consolidated)
- **Wicked**: `deriveThroneState()`/`throneRegister()` (→ `advanceGlobalCycle`, `/api/audience`,
  fallback); `computeCourtSentiment()` (→ incident selection + swarm cohesion + HUD);
  *Confessio Vana* intel reliability (`tortureEngine.ts:66-93/199-240`).
- **Ordinary**: six-axis disposition + coercive pass; the neighbour's **one line per cycle** from a
  pure `publicMood`; the two-directional temperament homeostat.
- **Peaceful**: **Fides ledger + `predatorRead`** (makes all 7 benevolent actions a wager);
  **Indutiae ceasefire** (writes the first `'neutral'` transition, reopens routes at −3 dominance);
  **Aurelia + `mediateFeud`** (a `'mediate'` mission kind against the automatic +3/cycle elite drift).

---

## 5. Structural opportunities (design specs, not code)

1. **Constitutional core** — 8 engine predicates: `intercessio` (one veto/cycle,
   `actionGating.ts`), `provocatio` (third plea + appeal stage, `strategyEngine.ts:1255/1418`,
   `types.ts:322`), `senatus consultum` quorum (`strategyEngine.ts:2441` → `swarmEngine.ts:565`),
   `tempus dictaturae` sunset (`imperialDictates.ts`), `lex peculatus` audit (`financeEngine.ts:93`),
   `nemo iudex in causa sua` (the throne judging its own raids, `strategyEngine.ts:1571-1572`),
   `iudicium Imperii` review, `probatio muneris` provenance (`access.ts`).
   *Red-team caution: putting `intercessio` inside `canPerformAction` and validating
   `officeProvenanceValid` on load both break saves — implement as load-time-safe predicates.*
2. **Underworld economy** — close the printer with bid/ask + moving price; add a laundering chain
   with haircut and throughput ceiling; add `institutionalIntegrity` with escalating bribe prices.
   Roman institutions to graft: *latrones*, *collegia* fronts, *publicani* tax-farming abuse,
   *de repetundae*, *ambitus*.
3. **Corridor Ledger** — six chokepoints (Gibraltar/Bosphorus/Suez/Hormuz/Malacca/Panama) as
   transit lists over the ten nations; a hostile naval power closes one corridor/cycle,
   switching its routes to `active:false` — which **already renders dark red**, so zero new UI.
   Teeth come from +6 threat per closure feeding the existing leash-with-deadline
   (`imperialMissionEngine.ts:302-309`). ~150 lines, no new defeat state.
4. **Expanded morality axis** — the deferred-consequence framework (§4) plus the dual catalogue.

---

## 6. Unfixed defects (prioritised)

| Sev | Defect | Where | Fix |
|---|---|---|---|
| P1 | Torture rewards client-authoritative | `App.tsx:1437-1466` | recompute/clamp grade server-side |
| P1 | LLM provider/model selection process-global; model strings barely validated | `server.ts:121`, `:591` | per-session config, validate model ids |
| P1 | `oppositionPower` overwritten every cycle | `strategyEngine.ts:3151` | **delete the overwrite** |
| P2 | ~33 `CampaignState` fields lack normalizer defaults; no schema version registry | `saveSystem.ts` | game-tester is adding (see its report) |
| P2 | `intercessio`-in-gate & `officeProvenanceValid`-on-load break saves | `actionGating.ts`, `access.ts` | implement as safe predicates |
| P2 | News→map hardcodes six of ten nations | `server.ts:1003` (mirror `:769`/`:980`) | iterate nation data |
| P3 | Munera modelled as profit; no *missio*/editor | `arenaTournamentEngine.ts:2`, `:919-967` | ruinous liturgy, missio verb |

---

## 7. Verification & tree state

| Gate | Result |
|---|---|
| `npm run lint` (tsc --noEmit) | **clean** |
| `npm test` | **363/363 pass** |
| `npm run build` | **passes** (new CSS rules verified in `dist`; graphics-designer) |
| E2E tier 1 | **61/80 pass, 19 fail** — SwiftShader/CDP + 3D camera/anim timing flakiness (a filtered rerun yields a different pass/fail set); not attributable to logic changes — rebuild `dist/` on an idle machine |
| Red-team claim audit | 25 accurate / 9 imprecise (line drift from concurrent edits) / 1 wrong |

---

## 8. Prioritised roadmap

**P0 — do first (cheap, high leverage):**
1. Delete the `oppositionPower` overwrite (`strategyEngine.ts:3151`).
2. Route blocking `AND → OR` (`strategyEngine.ts:3019`) + alliance-breaking guard.
3. Server-authoritative torture grading (`App.tsx:1437-1466`).
4. Wire `onRehabilitateInmate`; stop the free virtue farm (`benevolenceEngine.ts:14-58`).
5. Fix `makeExample` technique selection (`tortureEngine.ts:104`).

**P1 — the morality axis (the headline feature):**
6. `Debitum Cruentum` deferred-consequence queue.
7. Recurring-maintenance obligation for good acts.
8. Constitutional core (intercessio / provocatio / quorum + repeal).

**P2 — depth:**
9. Underworld market (bid/ask, laundering, institutionalIntegrity).
10. Corridor Ledger.
11. Terrain-by-nation; ten-nation news pipeline.
12. LLM config isolation; save-schema registry completion.

---

## Appendix — report index

| Report | File |
|---|---|
| Programmer | `docs/agents/programmer.md` |
| Historian | `docs/agents/historian.md` |
| Legal expert | `docs/agents/legal-expert.md` |
| Mathematician | `docs/agents/mathematician.md` |
| Psychologist | `docs/agents/psychologist.md` |
| Strategist | `docs/agents/strategist.md` |
| Geopoliticist | `docs/agents/geopoliticist.md` |
| Criminal-world specialist | `docs/agents/criminals.md` |
| Game tester | `docs/agents/game-tester.md` |
| Graphics designer | `docs/agents/graphics-designer.md` |
| Gameplay optimizer | `docs/agents/gameplay-optimizer.md` |
| Sadistic player | `docs/agents/sadistic-player.md` |
| Benevolent player | `docs/agents/benevolent-player.md` |
| Red team | `docs/agents/red-team.md` |
| Wicked mind | `docs/agents/wicked-mind.md` |
| Ordinary mind | `docs/agents/ordinary-mind.md` |
| Peaceful mind | `docs/agents/peaceful-mind.md` |
