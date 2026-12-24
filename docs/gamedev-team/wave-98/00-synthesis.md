# Wave 98 — Synthesis: The City Hears Itself

**Author:** lead (game-dev-lead) · **Wave:** 98 — first full sixteen-seat consolidated review (18 voices: 17–18 inside seat 03, 19 inside seat 06) after Wave 97 · **Inputs:** `wave-98/01`–`16` · **Written:** 2026-12-24 (Europe/Brussels), after the gate had read 16/16 seat reports.
**Scope of this synthesis:** this file only. No source, test, asset or git change is made by this task.

## Decision

The sixteen seats were read on the post-Wave-97 tree (HEAD `e14e93d`, dirty with peer streams). The build holds on the things Wave 97 just fixed (redteam: no new P0/P1; audio: PASS on W2-AUDIO-16; the thumbs refuse early, again, and lethal trial slay; the Mädchen slay settles once; the MORS poster is 524×118 and clear of actors). Three seats return **NO** — Crime Economics, Zersetzunger, Chemist — and one finding is a **P0**: `manipulate` at `src/game/lifeSimEngine.ts:545–561` pays +55 DA and +1 favour per click with no per-cycle guard, no victim-purse debit and an unconditional +1 persuasion; ten clicks on one citizen gave +550 DA, ethics 36 → −74 and left the citizen's purse at 410.

The other repeated wound is **the thumb moment**: The Thumbs open by themselves only after the vetting trial (`ONB-98-07`, P1), the pre-thumb forecast and the patron's named ask never reach the sand (`PSY-98-01`/`PSY-98-02`, P1), and the city's bronze cuts the new verdict Acta sentence at 43 characters (`L-98-01`, P1). The instruments also pay too freely: seven `simple_sabotage` clicks take a rival to disenfranchisement in one cycle (`Z-98-01`), a dose taken after the Vow of the Empty Cup keeps the vow (`CHEM-98-01`), an untouched seed still earns +19,666 DA over 40 idle cycles (`E98-01`), a defeated `verdict` patron card is charged −4 and called a refusal (`RT-98-01`), and the gate that certifies report completeness passes headings-only stubs (`H-01`).

Accept **nine** Wave-2 items for Wave 99 in five disjoint lanes. The work is deliberately split so one owner writes one file set; three engine items share a lane and land in sequence.

| # | ID | Seat | Sev | Lane | Player-visible result |
| :- | :--- | :--- | :--- | :--- | :--- |
| 1 | **W2-CRIME-ECON-98A** | 12 Crime Economics (`12-crime-economics.md`, CE98-01 **P0**, CE98-02) | P0 | A engine | Manipulate is a real coercion: paid out of the citizen's own purse, once per citizen per cycle, +1 persuasion only on success. |
| 2 | **W2-ZERSETZUNG-98-01** | 14 Zersetzunger (`14-zersetzung-officer.md`, Z-98-01) | P1 | A engine | One rival-side Zersetzung per cycle; the seventh click no longer erases a rival. |
| 3 | **W2-LORE-98-01** | 05 Storyteller + Lore (`05-storyteller-lore.md`, L-98-01/L-98-03) | P1 | A engine | The bronze Acta shows the whole verdict sentence, and the Veteran Citizen says what the thumb did to the city. |
| 4 | **W2-ONB-99-01** | 02 Gameplay + Onboarding (`02-gameplay-and-onboarding.md`, ONB-98-07) | P1 | B arena | Every arena show ends with The Thumbs in front of the player, not only the trial. |
| 5 | **W2-PSY-98A** | 03 Psychology + 17–18 (`03-player-psychology-personas.md`, PSY-98-01/02) | P1 | B arena | The crowd meter forecasts the chant during the bout; the staged patron's ask and −4 show at the verdict. |
| 6 | **W2-CHEM-EMPTY-CUP-98** | 13 Chemist (`13-chemist.md`, CHEM-98-01) | P1 | B arena | A dose after the Vow of the Empty Cup voids the vow — Auctoritas, streak and stipend. |
| 7 | **W2-HARNESS-REPORT-CONTRACT-01** | 10 DeepSeek Harness (`10-deepseek-harness.md`, H-01) | P1 | C gate | `wave:check` fails closed on stub reports (H1, evidence anchor, Unverified, footer, unfilled phrases). |
| 8 | **W2-ECON-98-01** | 16 Economist (`16-economist.md`, E98-01) | P1 | D economy | A recurring household upkeep makes power cost money each cycle and halves idle wealth. |
| 9 | **W2-LASTBREATH-CAPE-01** | 07 Art Refiner (`07-art-refiner.md`, AR98-01) | P2 | E visual | The condemned man's cape hangs instead of pitching 112.9° as a crimson board through the Last Breath rise. |

**Why these nine.** 1 is the only P0 and the cheapest closed door. 2 and 6 are the other two unlimited instruments. 4 + 5 + 3 are the three views of the same moment: the game now asks the player for a thumb but hides the ask, the forecast and the aftermath. 7 is the tool that let a no-evidence report pass a review gate — it must be true before more waves lean on it. 8 closes the largest economy hole the Economist measured. 9 is the wave's one visual truth defect: a 112.9° crimson board in the headline new pose.

**Not accepted now (one-line reasons):** W2-EUGENICS-HEREDITY-98-01 (P1; same `lifeSimEngine.ts` / `types.ts` / `saveSystem.ts` lane as 1 and 2 — next wave on a quiet lane); W2-PROGRAMMER-98-01 (P1; both it and 7 rewrite gate scripts and the shared manifest — do one at a time); W2-MALE-CAST-01 (large asset manifest + casting + clips; wave after the cape fix); W2-AUDIO-98-01 (world ambience zones; next); W2-PROP-98A (needs 3's `verdictBeliefLine`, so it follows 3); W2-PATRON-98A (small P2; queue with the next `arenaPatronage.ts` / `arenaSeason.ts` touch); W2-PK-98-01 (small P1 trial-ledger read-back; next); W2-ONB-99-02 (its ask is covered at the verdict by 5; the banner copy stays); W2-HARNESS-LIVE-GATE-01 (runner-up of 7); W2-CRIME-ECON-98B (tithe laundering; follows 1); W2-ZERSETZUNG-98-02 (State Control bounds); W2-CHEM-SUPPLY-98 (withdrawal supply door); W2-LORE-98-02 ("the trial never says MORS"); W2-PSY-98-03/04 (humiliate cost copy; mercy sating); RT-98-02/03/04 (settlement latches / id collision); W2-ECON-98-02 (Treasury ledger truth); W2-PK-98-02 (vow balance); W2-AUDIO-98-02 (ambience count); W2-MALE-CAST-02 (beast clips). Earlier deferred set still open: HIST-97-01/02, RT-97-02..05, PSY-97-02/03, MACH-97-02, VOICE-97-02, DW-07, W2-ANIM-MOTION-PROOF-02, W2-VERDICT-POSTER-LIVE-01, W2-ARENA-CONTACT-PROBE-01, W2-PARITY-96-01, R-04 humiliation E2E clean run.

## State entering the wave (lead-checked)

| Check | Result |
| :--- | :--- |
| Repo | HEAD `e14e93d` (`feat: update arena gameplay systems, UI components, tests, and documentation`, 2026-12-24 05:38:57 +0100); worktree dirty (62 paths at the seats' read, including peer-stream edits); no commit by this wave. |
| Review gate | `node scripts/gamedev-wave.mjs --wave 98 --require-synthesis` → **PASS** · 16 reports checked · 0 missing · 0 issues (all 16 landed with the frozen H1 + headings). |
| Parity | `node scripts/test-parity.mjs` → `PARITY OK` files=261 raw=25280/25280 lexical=25280/25280 nameChecks=2654 problems=0. |
| Seats' own runs | Seat 01: `npm run lint` exit 0, `npm test` 261/261. Seat 08: 261 files / 105,588 lines / 2,654 CASES rows / 25,280 assertions, TAP 14.38 s. Seat 04 saw one transient voiceEngine timer failure (passed twice in isolation). Others: read/probe only. |
| Not run by the lead | `npm run build`, full `npm test` on the post-98 tree, browser E2E — these belong to the verifier (Wave 99). |
| Shared task board | All sixteen review tasks `task-53`–`task-68` completed; no pending review tasks. |

## Accepted briefs — Wave 99

Each implementer reads the seat report named below for the full wording and the line anchors. The report's accepted section is the contract; this synthesis adds the lane, the report file and the manifest rule.

### 1. W2-CRIME-ECON-98A — Manipulate becomes a real coercion (P0)

*Seat 12 · full brief: `wave-98/12-crime-economics.md`, section "W2-CRIME-ECON-98A".*

**Objective.** A successful `manipulate` uses the same `lastCoercedCycle === campaign.cycle` guard as extort/pickpocket (first, no state change on refusal); the 55 DA comes out of the citizen's own purse (`min(55, agent.dinarii)`) and is debited on the existing write-back; a dry purse refuses before ethics, favour or persuasion move; `+1 persuasion` lives inside the success branch. `applyAgentEffect` spreads `...agent.relationship` into its rebuild so no dispatch, petition or arena effect erases the stamp. The caption says "up to 55 DA, once per cycle".

**inScope.** `src/game/lifeSimEngine.ts` (manipulate 545–561; write-back 705–722), `src/game/livingWorld/model.ts` (1182–1195), `src/components/PolityView.tsx` (caption 3154–3156), `src/game/lifeSimEngine.test.ts`, `src/game/livingWorldModel.test.ts`, `docs/gameplay-complete-guide.md` (§13.9 line only if it states the flat 55).

**Acceptance.** (1) agent dinarii 40 → player +40, agent 0; 300 → +55, agent 245. (2) second manipulate same cycle `success:false` + state deep-equal; `cycle += 1` allows it; manipulate→extort and extort→manipulate both refuse. (3) dinarii 0 leaves ethics, persuasion, owedFavors, stats.manipulationsPulled and player dinarii unchanged. (4) a failed manipulation grants no persuasion. (5) extort → `applyWorldEffects(…, { agent: { agentId, affinity: -12 } }, …)` → extort again refuses; `relationship.lastCoercedCycle` survives. (6) `./node_modules/.bin/tsx --test src/game/lifeSimEngine.test.ts src/game/livingWorldModel.test.ts` exit 0; `npm run lint` exit 0; `grep -n "nextDinarii += 55" src/game/lifeSimEngine.ts` no match.

**Out of scope.** Tithe/donation/bribe (CE98-03/04/07), `financeEngine.ts`, brawl/stealMarketItem, new save field or screen.

### 2. W2-ZERSETZUNG-98-01 — One rival strike per cycle (P1)

*Seat 14 · full brief: `wave-98/14-zersetzung-officer.md`, section "W2-ZERSETZUNG-98-01".*

**Objective.** In `src/game/propagandaEngine.ts:377–539` refuse a `rival_faction` Zersetzung before any DA, Shadow, record, deed or `schemesExecuted` write when a rival-faction strike has already landed in the current cycle; stamp the campaign on the first success. The ceiling holds across PolityView, CouncilView, the world whisper and `stepOperatives` (a Zersetzer operative idles without paying 65 DA). Use the campaign cycle number; a legacy save without the field may strike once.

**inScope.** `src/game/propagandaEngine.ts`, `src/game/types.ts` (`CampaignState`, near `rivalSchemesExecuted` ~3421), `src/game/saveSystem.ts` (normalise the new field to 0 when absent, near 584–599), `src/game/propagandaEngine.test.ts`, `src/game/operativeEngine.test.ts`, `docs/zersetzung-and-propaganda.md` (Operations paragraph 61–76).

**Acceptance.** Fresh 460 DA campaign, 78-influence rival, 7 × `simple_sabotage`: exactly the first ok, other six refused, dinarii 415, shadow 13, `schemesExecuted === 1`, `rivalSchemesExecuted === 1`, one deed, one record, influence 69, not disenfranchised; `cycle += 1` allows the next strike; an operative stepped after a manual strike leaves state unchanged; `tsx --test` the two files pass; `npm run lint` 0.

**Out of scope.** State Control bounds (Z-98-02), technique damage variety (Z-98-03), silent success, Hegemon gate relocation.

### 3. W2-LORE-98-01 — The verdict fits the bronze and the crier says what it did (P1)

*Seat 05 · full brief: `wave-98/05-storyteller-lore.md`, section "W2-LORE-98-01".*

**Objective.** The Acta's 3D bronze shows a whole verdict sentence on its 56-char face (victim *and* consequence) and the Veteran Citizen speaks the temper the thumb changed — in words, not numbers. Pure narrative; no new panel, widget, sound or model.

**inScope.** `src/game/actaDiurna.ts` (new `verdictActaFace(verdict, input?)`: face-sized act, no CYCLE lead, `—` clause, victim clipped, no `(+n more)`, ≤56), `src/game/propagandaEngine.ts` (new `verdictBeliefLine(verdict)` beside `VERDICT_BELIEF_DELTAS`: slay "The city holds its breath; fear rises in the Forum." / spare "The city breathes easier; trust rises in the Forum." / humiliate "The city laughs, and mutters behind their hand; resentment rises in the Forum."), `src/components/ImperiumWorld3DView.tsx` (only the Veteran blurb / Acta face wiring), `src/game/actaDiurna.test.ts`, `src/game/propagandaEngine.test.ts`, `tests/e2e/acta-diurna.mjs`, `docs/arena-breeding-gambling.md` if its voice table needs the new line.

**Acceptance.** For slay/spare/humiliate (two props + one `others`): a face's first line is ≤56 chars, ends with `”`, never `…`, names victim and outcome; `verdictActa` output stays byte-identical (67/70/94 chars); a 60-char victim still fits (clipped, named once); the Veteran blurb appends the belief line after a fresh `arena_verdict_` act and is unchanged otherwise; `tsx --test src/game/actaDiurna.test.ts src/game/propagandaEngine.test.ts` exit 0; `npm run lint` 0; `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/acta-diurna.mjs` exit 0 with one added assertion on `data-acta-face-lines` (no `…`, names the victim); `test:parity` after the lead's refresh.

**Out of scope.** Moving the thumb before the stroke (W2-HIST-97-01), Latin chant, general crier tally, barker trial gating (W2-LORE-98-02), new UI/SFX/GLB/balance.

### 4. W2-ONB-99-01 — The Thumbs reach the player at the end of every arena show (P1)

*Seat 02 · full brief: `wave-98/02-gameplay-and-onboarding.md`, section "W2-ONB-99-01".*

**Objective.** At any arena show's terminal phase (vetting trial, gladiator card, Mädchen Unterkind bout, patron card) the verdict drawer opens by itself once — the existing once-per-show effect at `src/components/CombatArena3D.tsx:5481–5492` widens from `isArenaTrial` to every arena theatre show (`hasArenaShow && arenaShow.finished`, same `loadEpoch:missionType:phase` key). The gold header return CTA (`:6004–6012`) and outcome `combat-conclude` (`:7728`) cannot take the player off the sand before a thumb is recorded (either disabled with the existing message shape or made to open the drawer — the report allows both; the trial keeps its exact message at `:6006`). Closing the drawer by hand stays closed for that show; the header chip re-opens it. Display only: no engine, save or payout change.

**inScope.** `src/components/CombatArena3D.tsx`, `tests/e2e/arena-verdict-auto.mjs` (new) or a case in `tests/e2e/madchen-arena-gameplay.mjs`, `docs/arena-humiliation-verdict.md` and/or `docs/arena-breeding-gambling.md` (one sentence each).

**Acceptance.** Non-trial victory with no chip click: `combat-arena-3d` `data-arena-overlay="verdict"`, `spectacle-verdict-chant` visible, the three buttons clickable (slay still disabled only in the trial); with a victory and no verdict both gold concludes are gated with a "give the thumb" title; the once-ref key still holds after a manual close; defeat screens gain no thumb gate; `verdictMemory.ts`, `arenaPatronage.ts`, `madchenOperations.ts`, `madchenBloodRites.ts` and save keys untouched; `npm run lint` + `tsx --test src/game/verdictMemory.test.ts src/game/madchenBloodRites.test.ts src/game/strategyEngine.test.ts` green; browser `--filter=arena-verdict-auto`, `--filter=arena-trial`, `--filter=madchen-arena-gameplay` green where the environment allows.

**Out of scope.** The patron banner ask (covered at the verdict by item 5), Acta signpost, guide panel, trial coach text, tuning, a new "decline the thumb" control, art/audio/animation.

### 5. W2-PSY-98A — Read the room before the thumb: live chant forecast + the patron's ask at the verdict (P1)

*Seat 03 · full brief: `wave-98/03-player-psychology-personas.md`, section "W2-PSY-98A".*

**Objective.** During the bout the crowd meter predicts the chant the tiers would demand if the thumb fell now, using the same pure `verdictChant(crowd, combat.crowdDemand)` the victory banner uses. In the card bill and the victory sheet the staged patron request's ask is shown (patron, condition line, named thumb). One pure selector in `src/game/arenaPatronage.ts` (e.g. `stagedPatronAsk(campaign)`) over `arenaSeason.patronRequests` where `status === 'staged'`, keyed by `patronRequestId`; no new state.

**inScope.** `src/components/CombatArena3D.tsx` (forecast line on the crowd meter 7105–7142; patron ask in the card bill 7082–7099 and the victory sheet 7559–7575; the named-thumb button gains a "patron −4 if refused" note when it differs from the chant), `src/game/arenaPatronage.ts`, `src/game/arenaPatronage.test.ts`, `src/game/voiceProse.test.ts`, `tests/e2e/arena-humiliation.mjs`, `docs/arena-humiliation-verdict.md`, `docs/arena-breeding-gambling.md`.

**Acceptance.** Before `combat.phase === 'victory'` `data-testid="crowd-chant-forecast"` exists in the crowd meter with `data-chant` equal to `verdictChant(crowd, combat.crowdDemand)` and visible text `VERDICT_CHANT_LINES[chant]`, no digits; a staged `verdict` patron request renders `data-testid="spectacle-verdict-patron"` with `patronRequestConditionLine(request)` and the `−4` from `PATRON_DEFIANCE_FAVOR`; only the named-thumb button carries the patron refusal note when it differs from the chant; existing preview/satiety/chant assertions and data-* stay; `tsx --test src/game/arenaPatronage.test.ts src/game/voiceProse.test.ts src/game/verdictMemory.test.ts` pass; `npm run lint` 0; `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-humiliation.mjs` exit 0 with the two new assertions.

**Out of scope.** Changes to `verdictPayout`, ladder, mercy bonus, chant thresholds, patron draw/settlement, save shape, a history ledger, inner-cost copy, audio, new dashboard, new test file.

### 6. W2-CHEM-EMPTY-CUP-98 — A dose taken after the vow voids the Empty Cup (P1)

*Seat 13 · full brief: `wave-98/13-chemist.md`, section "W2-CHEM-EMPTY-CUP-98".*

**Objective.** "The Empty Cup forgoes a dose this cycle" becomes true in both orders: keeping the vow and then taking a dose in the same cycle voids that cycle's Empty Cup — the Auctoritas it granted is removed, the streak step it bought is not kept, the chain it sits in cannot draw the 3-cycle stipend. Keeping the vow after a dose stays refused with the existing message. A single void helper is read by both orders.

**inScope.** `src/game/asceticEngine.ts` (void helper; `keepObservance` stamping rule), `src/game/viceEngine.ts` (`consumeSubstance` player branch 478–512), `src/game/spectacleInterventions.ts` (`spectacleDose`, `fighter.kind === 'player'` ~329–333), `src/game/asceticEngine.test.ts`, `src/game/viceEngine.test.ts`, `src/game/spectacleInterventions.test.ts`, `docs/gameplay-complete-guide.md:475` (one sentence).

**Acceptance.** Keep Empty Cup then dose same cycle: dose still applies, vow no longer counts (Auctoritas back to pre-vow, streak not grown, no coinVows carry, next `asceticStreak` excludes it), dose message names the broken vow; dose then keep stays refused with the existing message and untouched state; arena path voids the same way for a player fighter and leaves non-players alone; three dosed Empty Cups pay 0 DA, 0 ethics and do not reach `Ascetic` at streak 3; `tsx --test src/game/asceticEngine.test.ts src/game/viceEngine.test.ts src/game/spectacleInterventions.test.ts` pass.

**Out of scope.** Withdrawal supply door (W2-CHEM-SUPPLY-98), dose ladder, prices, habit/withdrawal arithmetic beyond the player-vow void.

### 7. W2-HARNESS-REPORT-CONTRACT-01 — Make `wave:check` enforce the report contract it advertises (P1)

*Seat 10 · full brief: `wave-98/10-deepseek-harness.md`, section "W2-HARNESS-REPORT-CONTRACT-01".*

**Objective.** For full review waves only (`wave >= 19` and not `--implementation`) `scripts/gamedev-wave.mjs` fails closed on each seat report unless it has: (a) first line `# Wave <N> — …`; (b) at least one executed-evidence anchor matching a `file:line` token; (c) the word `Unverified` (case-insensitive); (d) a read-only footer matching `/only file [a-z]+ is this report|no app\/tests\/git/i`; (e) no placeholder hit, with marker words matched **uppercase only**, and unfilled phrases (`Filled after`, `to be filled`, `lorem ipsum`) added. Warn (not fail) when a seat report is outside 150–250 lines. `--implementation` mode and historical waves stay green as today. The fixture for the stub-fails test lives in the unit test (tmp dir), not in the repo tree.

**inScope.** `scripts/gamedev-wave.mjs`; `src/game/gamedevWaveGate.test.ts` (update shared `report()` fixture at 47–68; add ≥4 CASES rows: headings-only stub fails naming the missing clauses, each single-clause removal fails once, unfilled-phrase stub fails, compliant 16-report fixture passes, Waves 87/91 still PASS); `docs/gamedev-team/README.md` (Toolkit gate bullet ~70; fix stale parity numbers at ~71 to files=261 raw=25280/25280 lexical=25280/25280 nameChecks=2654; delete the blank line ~52 so the Wave-8 row sits with its table); `.agents/skills/lex-gamedev-team/SKILL.md` (~105–111 name the four machine-enforced clauses / three when reviewed). Every changed line in README/SKILL stays in that scope.

**Acceptance.** `./node_modules/.bin/tsx --test src/game/gamedevWaveGate.test.ts` exit 0 with the new rows; `node scripts/gamedev-wave.mjs --wave 87` PASS 19/0/0; `--wave 91 --require-synthesis` PASS 16/0/0; `--wave 97 --implementation --require-synthesis` PASS 9/0/0; `node scripts/gamedev-wave.mjs --wave 98 --require-synthesis` PASS 16/0/0 (all sixteen reports already carry H1 prefix, Unverified, footer, ≥8 anchors); a stub fixture fails with issues naming at least H1, Unverified, footer, evidence anchor; `node --check scripts/gamedev-wave.mjs` 0; `npm test` 261/261; parity after lead refresh.

**Out of scope.** `--implementation` mode acceptance, roster change, edits to any seat report or `00-synthesis.md`, test-parity logic, running tests inside the gate (W2-HARNESS-LIVE-GATE-01), app source/E2E/AI prompts.

### 8. W2-ECON-98-01 — Charge the court: a recurring personal household upkeep (P1)

*Seat 16 · full brief: `wave-98/16-economist.md`, section "W2-ECON-98-01".*

**Objective.** Export a deterministic, finite-safe `personalUpkeep(campaign): number` from `src/game/financeEngine.ts` (non-negative integer DA) and charge it exactly once per `advanceGlobalCycle`, deducted from `dinarii` at the end of settlement with a floor of 0. Never create personal or imperial debt, never touch the fiscus or AMS treasury, never block the cycle. Calibrate so an untouched seed ends 40 idle cycles meaningfully poorer while never going broke: after 40 idle cycles from seed `dinarii − 460 ≤ 9,833`; `dinarii ≥ 300` at every one of 60 idle cycles. A flat 300 DA/cycle meets both (c2 528, c41 8,126, c61 11,388); a flat base plus a Dominance/rank term is also acceptable if the invariants pass. Surface the next charge in the Treasury & Loans block.

**inScope.** `src/game/financeEngine.ts` (constants + `personalUpkeep` + doc comment), `src/game/strategyEngine.ts` (one call inside `advanceGlobalCycle`, after settlement, before return; no other tick line changes), `src/game/financeEngine.test.ts` (new CASES rows), `src/components/PolityView.tsx` (Treasury & Loans block: `data-testid="polity-household-upkeep"`, number from the exported function), `docs/finance-engine.md`, `docs/gameplay-complete-guide.md` (one paragraph each), `scripts/test-parity-manifest.json` by the lead only.

**Acceptance.** Exact numbers: `personalUpkeep(seed) > 0`; one `advanceGlobalCycle` on `dinarii: 100_000` lowers dinarii by ≥ `personalUpkeep`; 40 idle cycles end `dinarii − 460 ≤ 9,833` and `dinarii ≥ 300` at every step of 60; `dinarii: 0`, 50, negative or non-finite never go negative and never change `personalDebt` / `imperialDebt`; fiscus, AMS treasury, dominance and `polityTick` unchanged by the deduction alone. `./node_modules/.bin/tsx --test src/game/financeEngine.test.ts` exit 0 with the new case count; `financeEngineFaucet.test.ts`, `wave90ReducedRationCost.test.ts`, `wave21RationPolicy.test.ts` still exit 0; `npm run lint` 0; `npm test` 261 pass, same file count (no new test file). Report pastes a probe of the seed idle trace before vs after at cycles 2, 6, 11, 21, 41, 61 plus the charge line items.

**Out of scope.** Any change to `borrowImperial`, `borrowPersonal`, `repayPersonal`, `transferToPersonal`, `transferToImperial`, `embezzleEthicsPenalty`, `imperialUpkeep`, `accrueInterest`, `IMPERIAL_CREDIT_RATIO`, debt-crisis thresholds or the ethics floor; no new currency/screen/event/modal/save field; no arena/patron/licence/route/ration tuning; no E2E; do not touch the seed's starting values.

### 9. W2-LASTBREATH-CAPE-01 — Let the cape hang through the Last Breath rise (P2, visual)

*Seat 07 · full brief: `wave-98/07-art-refiner.md`, section "W2-LASTBREATH-CAPE-01".*

**Objective.** Make the condemned man's cape hang with gravity through the "Last Breath" rise and the mockery writhe instead of pitching up as a 112.9° crimson board. Only the `cape` rotation channel is re-authored (both clips, all five rigs); every other bone, duration, sample count and end-pose contract stays. The rise still lifts the head ≥ 0.25 m.

**inScope.** `scripts/blender/arena_lastbreath_clips.py` (`last_breath_offsets` ~228: cape X → `−(0.62+0.24+0.34+0.42)·rise + 0.12·whip` with Y/Z sway capped ≤ 0.10 rad; `shame_writhe_offsets` ~278: cape X → `−1.42·rise + 0.12·flinching…` as in the report; `verify_export` adds the cape check); the five regenerated `public/models/verdict/arena_lastbreath_{citizen,vanguard,carnifex,heir_female,heir_male}.glb`; `docs/blender/arena_lastbreath_manifest.json`; `src/game/verdictClips.test.ts` (cape world tilt ≤ 30° over both clips); `tests/e2e/arena-fatality.mjs` (crimson px ≤ 900 in the victim box x 880–1300, y 380–580; settled ≤ 200; max crimson row ≤ 150; existing assertions untouched); regenerated `docs/screenshots/arena-lastbreath-rise-live.png` and optionally the clip paragraph of `docs/arena-realtime-theatre-and-fatality.md`.

**Acceptance.** Run `npm run lint` 0; `./node_modules/.bin/tsx --test src/game/verdictClips.test.ts` passes with the new cape case (≤30°; pre-fix peak recorded); generator prints `LASTBREATH_OK` for all five with the same 19 tracks, 49/52 samples, 1.60/1.70 s, ≤120 KB; `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-fatality.mjs` exit 0 with the new crimson ceiling (baseline 4,431 px, longest row 268 px at y=470; settled 117); `read_image` on the regenerated rise still shows the cape hanging from the shoulders and no detached gold ring; all five `verdict_last_breath`/`verdict_shame_writhe` GLBs rebuilt from the same script in the same run; no change to `CombatArena3D.tsx`, `livingCast.ts`, `skinnedCastAnimation.ts`, camera, title, audio, lights, props, or any existing E2E assertion.

**Out of scope.** Crowd emissive ramp (AR98-02), mock props (AR98-03), duplicate capture (AR98-04), peer root-motion stream, textures, Blender model changes beyond the two cape rows, exposure, title typography. Blender may be unavailable — if no Blender binary is usable the owner must record that, do the script/test edits, and not mark the item done.

## Wave 99 — lanes, order, files

| Lane | Owner (shared task) | Items, in order | Files (owner writes only these) |
| :--- | :--- | :--- | :--- |
| A | Wave-99 engine (`w99-engine`) | 1 W2-CRIME-ECON-98A → 2 W2-ZERSETZUNG-98-01 → 3 W2-LORE-98-01 | `src/game/lifeSimEngine.ts`, `src/game/livingWorld/model.ts`, `src/game/propagandaEngine.ts`, `src/game/actaDiurna.ts`, `src/game/arenaTrial.ts` no, `src/game/types.ts`, `src/game/saveSystem.ts`, `src/components/PolityView.tsx` (3154–3156 caption only), `src/components/ImperiumWorld3DView.tsx` (Veteran/Acta wiring only), their tests (`lifeSimEngine.test.ts`, `livingWorldModel.test.ts`, `propagandaEngine.test.ts`, `actaDiurna.test.ts`, `operativeEngine.test.ts`), `tests/e2e/acta-diurna.mjs`, the listed docs |
| B | Wave-99 arena (`w99-arena`) | 4 W2-ONB-99-01 → 5 W2-PSY-98A → 6 W2-CHEM-EMPTY-CUP-98 | `src/components/CombatArena3D.tsx`, `src/game/arenaPatronage.ts`, `src/game/asceticEngine.ts`, `src/game/viceEngine.ts`, `src/game/spectacleInterventions.ts`, their tests (`arenaPatronage.test.ts`, `voiceProse.test.ts`, `verdictMemory.test.ts`, `madchenBloodRites.test.ts`, `asceticEngine.test.ts`, `viceEngine.test.ts`, `spectacleInterventions.test.ts`, `strategyEngine.test.ts` only as existing pins demand), `tests/e2e/arena-humiliation.mjs`, `tests/e2e/arena-verdict-auto.mjs` (new) or the case in `madchen-arena-gameplay.mjs`, the listed docs |
| C | Wave-99 gate (`w99-gate`) | 7 W2-HARNESS-REPORT-CONTRACT-01 | `scripts/gamedev-wave.mjs`, `src/game/gamedevWaveGate.test.ts`, `docs/gamedev-team/README.md` (toolkit bullet / parity numbers / blank line), `.agents/skills/lex-gamedev-team/SKILL.md` (~105–111) |
| D | Wave-99 economy (`w99-economy`) | 8 W2-ECON-98-01 | `src/game/financeEngine.ts`, `src/game/strategyEngine.ts` (one call in `advanceGlobalCycle`), `src/game/financeEngine.test.ts`, `src/components/PolityView.tsx` (Treasury & Loans block only), `docs/finance-engine.md`, `docs/gameplay-complete-guide.md` |
| E | Wave-99 visual (`w99-visual`) | 9 W2-LASTBREATH-CAPE-01 | `scripts/blender/arena_lastbreath_clips.py`, the five `public/models/verdict/*.glb`, `docs/blender/arena_lastbreath_manifest.json`, `src/game/verdictClips.test.ts`, `tests/e2e/arena-fatality.mjs`, `docs/screenshots/arena-lastbreath-rise-live.png`, `docs/arena-realtime-theatre-and-fatality.md` (clip paragraph only) |

**Shared-file etiquette.** Lane A and lane D both touch `src/components/PolityView.tsx` (A: the Manipulate caption at 3154–3156; D: one line in the Treasury & Loans block) — these regions are disjoint; do not reflow the file. Lane A owns `propagandaEngine.ts` and `propagandaEngine.test.ts` end-to-end this wave. Lane B owns `CombatArena3D.tsx`, `arenaPatronage.ts`, `asceticEngine.ts`, `viceEngine.ts`, `spectacleInterventions.ts`. Nobody else edits these. If a peer change lands in a file you own, re-read the region before each edit and mention it in the report.

**Parity manifest — lead only.** `scripts/test-parity-manifest.json` must NOT be edited by implementers this wave: several lanes add assertions to shared test files and the manifest's global baseline is one number. The lead performs one consolidated refresh after all accepted items land (scan the changed test files, append new caseName entries, update `registeredCases`, `assertCallsRaw`, `assertCallsLexical`, `logicalCaseCount`, `baseline.*`), then the verifier runs `npm run test:parity` to green. Mid-wave a red parity gate is expected and is not a finding. (Item 7's own seat wording says "refresh the row"; this synthesis overrides that line for this wave.)

**Reports (Wave 99, `docs/gamedev-team/wave-99/`).** Each owner writes its implementation report as one of `01-systems-exploits.md`, `02-arena-verdict-legibility.md`, `03-gate-contract.md`, `04-household-upkeep.md`, `05-lastbreath-cape.md` — with the gate headings `## Verdict`, `## Wave-2 task` (≥80 chars; what remains), `## Confidence`, plus an evidence section. The verifier writes `06-verification.md`; the reviewer writes `07-review.md`; the lead writes `08-lead-closeout.md` and this `00-synthesis.md`. In `--implementation` mode the gate walks every `.md` except `00-synthesis.md`, so every one of these needs the three headings. No report may contain the gate's placeholder marker words (case-insensitive: the three-letter work marker, its "to be decided" sibling, the "fix me" marker) or `{{…}}` / `[PLACEHOLDER]`.

**Verification (after all lanes land + lead manifest refresh).** `npm run lint` exit 0; `npm test` 261/261 (same 261 files; CASES rows only, no new test file except the new E2E script which is not a unit test); `npm run build` exit 0; `npm run test:parity` PARITY OK with the refreshed manifest; `node scripts/gamedev-wave.mjs --wave 99 --implementation --require-synthesis` PASS; targeted suites for each item; the named E2E scripts where the browser environment permits (record any environment-blocked run honestly, as in Waves 96–97). The reviewer returns PASS or NEEDS REVISION with blocking findings.

**Rollback.** No commit is made by this wave. Reverting means undoing only the Wave-99 hunks in the files above — never `git checkout` of a whole file, because most of these files already carry uncommitted peer edits. The Blender regeneration is reversible by re-running `arena_lastbreath_clips.py` from the previous script revision only after that revision is saved; the generated GLB bytes and manifest go together.

**Confidence.** High on the analysis: every accepted item was reproduced by its seat with a probe or exact source anchor, and the gate + parity were re-run on this tree. Medium on the Blender lane (tool availability) and on browser E2E repeatability (the loaded machine produced CDP 1006 crashes in Waves 97). Unknowns left to the verifier: `npm run build` after the edits, the re-measured idle-wealth trace once a calibration is chosen, the final face-line character lengths for long victim names.
