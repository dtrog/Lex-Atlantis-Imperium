# Wave 115 — Economist Review: The Shadow Ledger

Seat: Economist (review only). Question: what does the Jungen path cost the player
(doses, labs, psychiatrists, missions) and what does it return — is the economy
balanced, and what should the next implementation wave build?

## Verdict

**FAIL as a closed economy; conditional pass as a design. Grade: D+.** The Jungen are
three ledgers that never meet. In the shipped loop a player pays nothing to enrol, drill,
treat or roll darkness (`jungenEngine.ts:131-169`, `:211-225`, `:273-315`;
`jungeTargetOps.ts:185-219`), can spend 60 DA (Zersetzung) or 90 DA (torture) on a strike
(`jungeTargetOps.ts:89-114`), and gets back a once-per-son 30 DA + 5 crowd-fervour
graduation purse (`jungenEngine.ts:176-203`) — half of one Zersetzung strike over four
cycles. The real revenue engine, the Wave-113 mission board, is engine-only (no UI/App
importer; grep below) and is dropped by the save normaliser (`saveSystem.ts:1466-1572`),
so once wired it would pay the same petition again on every reload. Measured over 300
seeded cycles with one graduate, the leading petition is worth **78.0 DA/cycle** in
expected reward (average max 115.7 DA; 204.8 DA if all four offers could be served), yet
the designed dose sink is dominated: Nectar at darkness 50 costs 88 DA plus a 35 DA stock
unit (`viceEngine.ts:25`) for +6 darkness, while optimal play already earns 78 DA with
free methods and the only darkness-scaled method (talk) earns 17.7 DA/cycle at darkness
10, 22.7 at 50, 32.1 at 100. A rational player never doses and never talks; the Jungen
path currently returns 7.5 DA/cycle per graduate against a 300 DA/cycle household upkeep
(`financeEngine.ts:108`). Balance verdict: the numbers are workable, but the prices are
not enforced and the only paying work is unreachable.

## Evidence inspected

- `doctrine/atlantis-jungen.md` (497 lines) — mission board :150-215, dosage table
  :224-239, cost formula :232-233, graduation :359-362.
- `src/game/jungenEngine.ts` (416 lines) — constants :33-44, enrolment :131-169,
  graduation award :176-203, drills :211-225, "rites not yet required" comment :227-232,
  treat :273-315, seizure :347-416.
- `src/game/jungeTargetOps.ts` (453 lines) — strike table :89-114, darkness die
  :185-219, `jungeStrike` :341-453 (cost check :376-383).
- `src/game/jungenOperations.ts` (191 lines) — divisor :27, dose table :52-56,
  `doseJungeVice` :80-182 (cost :108-111, stock decrement :143-150, darkness booking
  :169).
- `src/game/jungenMissionBoard.ts` (1092 lines) — constants :60-82, methods :131-201,
  reward bands :356-381, bid score :489-499, generation :595-605, lock :684-695,
  `canServe` :708-730, outcome :752-805, outbid :815-856, `resolveJungenMission`
  :881-1092.
- `src/game/viceEngine.ts` (799 lines) — base prices :23-27, sell spread :31, initial
  stock :103-105, production :193-201, `buildDrugLab` :564-612.
- `src/game/financeEngine.ts` — household upkeep :108, charge :128-135, Aether upkeep
  :169-173. `src/game/data.ts:167-194` — starting purses 460/420/680/440.
  `src/game/familyPsychiatrist.ts:22,159-224` — fee schedule and target kinds.
- `src/game/saveSystem.ts:1466-1572` (return without `missionBoard`; `consumedCycle`
  kept :1542-1544), `src/game/types.ts:588-600` (`consumedCycle` field :596), `:631`
  (`missionBoard?`).
- `src/App.tsx:3783-3801` (enrol/treat handlers), `:3887-3905` (die/strike handlers),
  `src/components/JungenOperationsPanel.tsx:186,249-250`, `src/game/strategyEngine.ts:4833,4839`.
- **Commands run:**
  - `./node_modules/.bin/tsx --test src/game/jungenEngine.test.ts
    src/game/jungenOperations.test.ts src/game/jungenMissionBoard.test.ts
    src/game/jungeFairGame.test.ts src/game/familyPsychiatrist.test.ts` → 5 files,
    61 cases (9+14+11+15+12), 0 fail, 0 skipped, 293 ms.
  - A throwaway `/tmp/w115_econ_probe.ts` (300 cycles, `createInitialCampaign`
    arbitrator profile, one graduated Junge `darkness:10`, `ensureJungenMissionBoard` +
    `jungenMissionQueue`) — leader class split, average reward, outbid cost, offer EV.
    A second probe `/tmp/w115_econ_probe2.ts` — resolve-aware per-target EV from
    `JUNGEN_MISSION_METHOD_TABLE` (`chance × reward/target` if
    `resolve ≤ erosion(method, darkness)`, `hire_actors` net 25 DA), darkness 10/50/100;
    both deleted after the run. A third probe ran `normalizeJungenRecord` on a record
    carrying `missionBoard` and a `viceDoses[0].consumedCycle`.
  - grep census: `jungenMission` in `src/App.tsx` + `src/components/*` → 0;
    `doseJungeVice` outside definition/tests → 0; `heirJungenHeat` reads → writers only
    (`jungeTargetOps.ts:380,429`; `jungenMissionBoard.ts:1015`);
    `blind_eye|keep_post|indulgence` outside `types.ts` + `jungenMissionBoard.ts` → 0;
    `consumedCycle` outside `types.ts` + `saveSystem.ts` → 0.
- **Not run — see Unverified:** full `npm test`, `npm run lint`, build, any browser/E2E,
  or a real save→load in the app.

## Findings

### Price list — what the Jungen deliverable actually costs and pays (one graduate)

| Lever | Charged in the shipped loop? | Price in the engine | Return | Reachable now |
| :--- | :--- | :--- | :--- | :--- |
| Enrol + 4 drills | 0 DA (`jungenEngine.ts:131-169`, `:211-225`) | — | 30 DA + 5 `crowdFervor` once (`:35-36`, `:176-203`) | yes |
| Psychiatrist | 0 DA, 4 lifetime sessions, d6+3 (`:273-315`) | no fee, no family-post link (`familyPsychiatrist.ts:159-224`) | −4…−9 darkness per session | yes |
| Darkness die | 0 DA, +6–12, repeatable (`jungeTargetOps.ts:185-219`) | — | darkness (a liability) | yes |
| Strike (Zersetzung / torture) | 60 / 90 DA, spent before the roll, even on failure (`:89-114`, `:376-383`) | — | deeds, belief shift, heat; no DA | yes |
| Dose (Nectar / Soma / Dust) | unreachable | `price × darkness / 20`: 18/88/149 at darkness 10/50/85 (Nectar, base 35) plus one stock unit; Soma 9/45/77; Dust 35/175/298 (`jungenOperations.ts:108-111`; `viceEngine.ts:23-27`) | +6/+4/+8 darkness booked at once (`:169`); the `consumedCycle` bonus has no writer (`types.ts:596`) | no |
| Mission board | unreachable | methods 0–25 DA per target; rewards 20–150 DA + favour 1–3 + silence 0–3 + 0–1 perk, pro-rata (`jungenMissionBoard.ts:131-201`, `:356-381`) | **78.0 DA/cycle EV** for the leader (measured) | no |
| Drug lab | yes (vice economy) | 600 DA + 3 Promethium + 2 Aether Cores (`viceEngine.ts:564-612`), 2 Aether/cycle (`financeEngine.ts:171`) | 4 units/cycle with one worker at cap 20 (`viceEngine.ts:193-201`); no Jungen link | yes, but no Jungen coupling |

Household upkeep is a flat 300 DA/cycle (`financeEngine.ts:108`); starting purses are
420–680 DA (`data.ts:167-194`).

### Measured economics (300 seeded cycles, one graduated Junge, darkness 10)

| Metric | Value |
| :--- | :--- |
| Leading petitions by patron class | council_rival 242 · authority_official 45 · authority_private 13 · neighbour_dispute 0 |
| Average leader reward | 115.7 DA · favour 2.45 · silence 0.63 · perk 0.81 · targets 2.93 |
| Optimal EV, leader only (darkness 10 / 50 / 100) | 78.0 / 78.0 / 78.0 DA per cycle |
| Talk-only EV, leader only (darkness 10 / 50 / 100) | 17.7 / 22.7 / 32.1 DA per cycle |
| EV if all four offers were servable | 204.8 DA per cycle |
| Leader is the highest-DA offer | 71.7% of cycles; when not, average outbid 29.9 DA |
| Best method per target (879 leader targets) | destroy_character 724 · intimidate 155 · talk 0 · hire_actors 0 · extort 0 |
| Targets breakable by talk (erosion 18 → 22.9) | 25% at darkness 10 · 31% at 50 · 44% at 100 |

Dose price path (`round(price × darkness / 20)`, `jungenOperations.ts:111`; base prices
`viceEngine.ts:23-27`):

| Substance | base | d10 | d50 | d85 | d100 | stock unit consumed |
| :--- | ---: | ---: | ---: | ---: | ---: | :--- |
| Soma | 18 | 9 | 45 | 77 | 90 | 1 |
| Nectar | 35 | 18 | 88 | 149 | 175 | 1 |
| Dust | 70 | 35 | 175 | 298 | 350 | 1 |

### Findings table

| ID | Severity | Evidence | Impact / repro | Recommended fix |
| :--- | :--- | :--- | :--- | :--- |
| E1 | P1 | `jungenMissionBoard.ts:595-605` generates four petitions; grep for `jungenMission` in `src/App.tsx` and `src/components/` = 0; reachable Jungen actions are only `App.tsx:3783-3801,3887-3905` (enrol, treat, die, strike). | The Junge's only income (78.0 DA/cycle EV per graduate, avg leader reward 115.7 DA over 300 seeded cycles) is unplayable. The reachable loop is a net sink: a 30 DA graduation purse over 4 cycles vs 60/90 DA per strike. One graduate's board EV is 26% of the 300 DA upkeep; four graduates ≈ 104%. | Take W2-CRIME-115-01 (wire queue/resolve/outbid into the panel); then W2-ECON-115-01 for the price pass. Do not tune numbers before the board is playable. |
| E2 | P1 | `saveSystem.ts:1466-1572` returns no `missionBoard` (`types.ts:631` has it); probe: `missionBoard` survived = false; `ensureJungenMissionBoard` (`jungenMissionBoard.ts:646-675`) redraws the same seeded offers with `resolutions: []`. | Latent exploit once E1 is wired: save→load lets the same leading petition be served and paid again — avg reward 115.7 DA, 78.0 DA EV, unbounded repeats per cycle. | Must land inside the board-wiring task (acceptance: round-trip keeps `missionBoard`; second resolve after reload is refused). |
| E3 | P1 | `doseJungeVice` (`jungenOperations.ts:80-182`) has no caller outside tests; cost `:108-111`; consumes stock `:143-150`; books +darkness at `:169`; `consumedCycle` never written (`types.ts:596`; `saveSystem.ts:1542-1544` only preserves it); the only use of darkness is talk erosion ×(1+0.003/point) (`jungenMissionBoard.ts:82`, `:752-805`). | Dose is unreachable and dominated. At darkness 50, Nectar costs 88 DA + a 35 DA stock unit for +6 darkness whose marginal talk-only EV is 0 (no new resolve band; +0.324 erosion per target). A dose can never pay for itself: at darkness 10 Nectar costs 18 DA + 35 DA stock and the best legal method earns 78 DA without any darkness. | W2-ECON-115-02: consume the pending dose at the next matching rite (set `consumedCycle`) and retune talk so darkness has a buyer; until then keep the dose path hidden. |
| E4 | P1 | Free: `jungenEngine.ts:131-169` (enrol), `:211-225` (auto-drill), `:273-315` (treat, no fee, lifetime cap). Heat written at `jungeTargetOps.ts:380,429` and `jungenMissionBoard.ts:1015`, but `heirJungenHeat` is read only by those writers; grep finds no consumer. Seizure (`jungenEngine.ts:347-416`) writes a chronicle/operation only. Graduation needs only drills (`:227-232`). | Every doctrine "cost" is free or write-only: no trade-off, no reason not to carry 100 darkness, and `silence`, heat, `blind_eye` protection and the psychiatrist have no price. This is why the balance cannot close. | W2-ECON-115-01 below: fee per session, one die per cycle, heat settles in DA and cools. |
| E5 | P2 | Bid weights `jungenMissionBoard.ts:72-82` (favour 25, silence 10, perk 40), bid score `:489-499`; only the leading petition is servable `:708-730`; outbid `:815-856`. Perk labels have no consumer outside `types.ts` + the board (grep). Measured: leader is council_rival 242/300, authority_official 45, authority_private 13, neighbour_dispute 0; leader is the highest-DA offer only 71.7% of the time; switching costs avg 29.9 DA when it is not. | The queue ranks on money the code never pays: perks are signifiers; favour is real only via `owedFavors` (`civicRolesEngine.ts:285,490`); silence reduces a heat ledger with no consequence. The richer petition is locked behind a surcharge averaging ~30 DA of a ~70 DA edge; 3 of 4 offers are locked each cycle (all-four EV 204.8 vs servable 78.0). | After wiring: apply perks/silence in the consequence pass (W2-CRIME-115-02) or take them out of the bid score; show the DA shortfall next to the outbid button. |
| E6 | P2 | Method table `jungenMissionBoard.ts:131-201`: talk chance .62 / erosion 18; intimidate .74 / 16 / free; destroy_character .66 / 36 / free; resolve range 12–34 (`:63-65`); talk scaling `:82`. Resolve-aware probe over 300 leaders (879 targets): destroy_character 724, intimidate 155, talk 0, hire_actors 0, extort 0. Talk-only EV for the leader: 17.7 / 22.7 / 32.1 DA at darkness 10/50/100; optimal EV 78.0 at all three. | The doctrine's signature hook — darkness sharpens Zersetzung — never pays: talk is dominated by free alternatives at every darkness (erosion reaches only 22.9 at 100, below destroy's 36) and has lower chance. Any dose bought to boost talk is a loss. | W2-ECON-115-02: let talk break higher resolve at high darkness or lift its chance; acceptance on the same 300-cycle probe. |
| E7 | P2 | Graduation 30 DA + 5 `crowdFervor` once (`jungenEngine.ts:35-36,176-203`), no cost, `graduated` latch makes it idempotent; strike 60/90 DA (`jungeTargetOps.ts:89-114`). | The bursary is 7.5 DA/cycle amortised — 2.5% of the 300 DA upkeep — and a graduate who stages one Zersetzung strike is net −30 DA over his whole training. As a bounty it is fine; as the only return it is a token. | Keep 30 DA (do not inflate it); the fix is the board + prices, not a bigger purse. |
| E8 | P2 | `strategyEngine.ts:4833` runs only `checkJungenShadowSeizure(stepJungenTraining(...))` for the school; no heat settle, board rollover or dose consumption. `strategyEngine.ts:4839` charges the 300 DA household bill. | No per-cycle Jungen economic ledger exists: the levers depend on the player clicking (`App.tsx:3887-3905`) and do nothing at settle except one narrative seizure. | Place the heat bill beside `:4833` (W2-ECON-115-01); keep it additive before `chargePersonalUpkeep` (`:4839`). |

**What is already strong.** The mission board is deterministic, pure and seeded
(`jungenMissionBoard.ts:595-605`), with a readable ladder of five methods, four patron
classes and 20–150 DA rewards (`:131-201`, `:356-381`); pro-rata payment, leader-only
queueing and the exact outbid shortfall (`:708-730`, `:815-856`) are fair and testable.
`owedFavors` favour has a real sink through Favour Called (`civicRolesEngine.ts:285,490`).
`doseJungeVice` refuses without spending on every guard and enforces one dose per cycle
(`jungenOperations.ts:96-115`), and the `consumedCycle` field is already typed and
save-normalised (`types.ts:596`; `saveSystem.ts:1542-1544`) — the dose payoff is
implementation-ready. Labs are fully capitalised (600 DA + 3 Promethium + 2 Aether Cores +
2 Aether/cycle) — a real capex, just unwired to the Jungen. All 61 cases in the five
Jungen-focused suites pass.

## Wave-2 task

### W2-ECON-115-01 — Price the shadow: charge for the cure, latch the die, bill the heat

**Goal.** With the mission board wired (W2-CRIME-115-01), make the Jungen's three free
levers cost dinarii and make the write-only heat ledger settle in DA — no new content or
screens. After this task a player choosing to carry darkness faces a price, `silence` has
cash value, and the psychiatrist is a budget line rather than a free button.

**Files (disjoint from W2-CRIME-115-01 except one panel line).**

- `src/game/jungenEngine.ts` — `treatJungeDarkness` charges a flat fee (proposal: 25
  DA/session, refuse with the same state when the purse is short); add `settleJungenHeat`
  (or extend `checkJungenShadowSeizure`) to charge `min(dinarii, max(0, heat - 40))` DA
  at cycle settle and cool heat by 10 to a floor of 0.
- `src/game/jungeTargetOps.ts`, `src/game/types.ts`, `src/game/saveSystem.ts` (Jungen
  block only) — latch `rollJungeDarkness` to one success per cycle per Junge via an
  optional `darknessRolledCycle` carried through `normalizeJungenRecord`.
- `src/game/strategyEngine.ts:4833` — call the heat settle inside the existing Jungen
  step (before `chargePersonalUpkeep` at `:4839`).
- `src/components/JungenOperationsPanel.tsx` — show the 25 DA price and the shortfall on
  `jungen-treat-*`; show `heat/100` and the projected cycle bill.
- Tests — extend `src/game/jungenEngine.test.ts` (fee, heat settle) and
  `src/game/jungeFairGame.test.ts` (die latch, save round trip).

**Acceptance.**

1. `dinarii: 10` → `treatJungeDarkness` returns `ok:false` and the identical state
   (session not spent, darkness unchanged); `dinarii: 25` → success and the purse falls
   by exactly 25 while reduction stays d6+3; the 4-session cap still refuses.
2. Two `rollJungeDarkness` calls in one cycle: first succeeds (+6–12), second returns
   `ok:false` with an equal state; after `cycle + 1` it succeeds again;
   `normalizeJungenRecord(JSON.parse(JSON.stringify(jungen)))` preserves the latch.
3. At settle with `dinarii: 200` and heat 100 → −60 DA and heat 90; heat 30, `dinarii:
   200` → +0 DA and heat 20; `dinarii: 5`, heat 100 → purse floors at 0 (no negative).
4. The Jungen panel renders the fee, heat meter and projected bill (`data-testid`
   hooks); one focused test/E2E covers the short-purse refusal and the second-roll
   refusal. `npm run lint` exit 0; `./node_modules/.bin/tsx --test
   src/game/jungenEngine.test.ts src/game/jungeFairGame.test.ts
   src/game/jungenOperations.test.ts src/game/jungenMissionBoard.test.ts
   src/game/familyPsychiatrist.test.ts` green; `npm run --silent test:parity` exit 0
   after the standard manifest refresh.
5. Any existing Jungen case asserting free treatment/free die is updated with a one-line
   rationale; no other engine's numbers move.

**Out of scope.** Mission-board UI wiring and `missionBoard` persistence
(W2-CRIME-115-01); rites, graduation gate, gang, strike victim outcomes; dose-payoff
consumption and dose tray (W2-ECON-115-02 / W2-CHEM-115-02); reward-band or method-table
retuning; perk/silence mechanics; family psychiatrist fee schedule; any new screen or
route.

**Runner-up — W2-ECON-115-02 "Make darkness worth buying" (after W2-CRIME-115-01 and
W2-CHEM-115-02).** Consume a pending dose at the next matching rite by setting
`consumedCycle` (already typed at `types.ts:596` and preserved at `saveSystem.ts:1542-1544`),
let a pending Nectar dose apply to a board `talk` resolution, and retune talk so it is
not dominated (e.g. break resolve ≥ 24 at darkness 100, or lift its chance above the
free alternatives on the band it can break). Files: `jungenOperations.ts`,
`jungenMissionBoard.ts`, `jungeTargetOps.ts` + tests. Acceptance: deterministic 300-cycle
probe at darkness 10/50/100 selects talk for ≥1 target on a typical leader, and a Nectar
dose at darkness 20 is EV-positive. Do not start before a buyer for darkness exists.

## Confidence

- **High** that the mission board and dose sink have no UI caller and that `missionBoard`
  is dropped while `consumedCycle` is preserved — grep census plus the normaliser probe,
  both reproducible in seconds.
- **High** on every price anchor (upkeep, fees, reward bands, dose cost, lab capex) and on
  the 61-case green focused run.
- **Medium-high** on the EV magnitudes: one fixture (arbitrator profile, one graduate,
  `darkness:10/50/100`, cycles 1–300, fresh state each cycle, no darkness accumulation,
  seizure not applied, no favour/perk valuation, leader-only and optimal per-target
  method). The 78.0 vs 204.8 DA spread, talk being dominated, and the leader-only lock
  are code properties, not sample noise; absolute payouts will shift with the campaign
  seed and graduate count.
- **Unverified:** full `npm test`, `npm run lint`, the production build, any browser/E2E
  run, the real save→load path in the app, multi-graduate income scaling over a long
  campaign, and whether the lead merges W2-ECON-115-01 with a sibling wiring task.
  Probes lived in `/tmp` and were deleted.

---

_Read-only review. The only file written is this report:
`docs/gamedev-team/wave-115/16-economist.md`. No app/tests/git changes; probe scripts
ran from `/tmp` outside the repository and were deleted._
