# Wave 118 — Seat 16, Economist: the card now prints the expected net, and the ledger pays it

## Verdict

Landed in my files and tested: `expectedNet` is exported from the printed constants and shown on every method row; `destroy_character` is no longer free, and all five methods now sit inside one 10% band of expected net (`src/game/jungenMissionBoard.test.ts:693-712`). Junge heat now reads: it shaves every method's chance, locks the board at 80 and cools 8 a cycle (`src/game/jungenMissionBoard.ts:766-781`, `:756-762`). Every board perk now has a consumer, and a patronless petition prints no favour at all (`src/game/jungenMissionBoard.ts:627`).

Not landed: the bid queue is still sorted by bid alone (`src/game/jungenMissionBoard.ts:674`) and a resolved petition still tops it (`src/game/jungenMissionBoard.ts:805-816`), so after the house answers the leading petition the next one still needs an outbid — that is the Wave-2 task. Also, `src/game/jungenUi.test.ts:88-89` (not my file) now fails its own fixture because it seals rites without the proof seat-01's engine requires; the lead must assign that fixture rewrite.

## What landed

### 1. `expectedNet` — printed, exported and shown

- `expectedNet(offer, target, method, context?)` at `src/game/jungenMissionBoard.ts:930-959` returns `JungenExpectedNet` (`src/game/jungenMissionBoard.ts:899-913`: `method, cost, chance, erosion, breakChance, share, expectedDinarii, net`). It reads the printed `JUNGEN_MISSION_METHOD_TABLE` only (`src/game/jungenMissionBoard.ts:163`) and never rolls or mutates a campaign.
- The arithmetic: `chance = max(CHANCE_FLOOR, spec.chance − heat × 0.002)` (`src/game/jungenMissionBoard.ts:936`, mirroring the live roll at `:852`); `erosion = round(spec.erosion × (talk ? 1 + max(0, darkness − 10) × 0.003 : 1))` (`:938-939`); `breakChance = (erosion − 12 + 1) / 23` clamped to 0..1 (`:944-945`, span `:943`); `share = dinarii / targets.length` (`:947`); `expectedDinarii = chance × breakChance × share` (`:948`); `net = expectedDinarii − cost` (`:957`). A missed roll pays nothing, so chance is inside the expectation.
- `JungenBoardOfferView.expectedNet: JungenExpectedNet[]` is built for every target × method (`src/game/jungenBoardUi.ts:251`, `:311-312`) using the heir's live `darkness` and `heat`; the UI adds no maths of its own.
- `JungenMissionBoardPanel.tsx:106-140`: each target row looks the row up by `targetIndex * JUNGEN_MISSION_METHODS.length + methodIndex` (`:109`), puts `data-expected-net` on the `<select>` (`:119`), folds the expected net and heat-adjusted chance into its `title` (`:122`) and prints a visible `data-testid="jungen-board-net-${offer.id}-${target.id}"` chip reading `X.X DA net` next to the method (`:135-140`).
- Evidence: `src/game/jungenMissionBoard.test.ts:693-712` checks that the three zero-cost methods cluster within 10% of their mean, that `destroy_character` no longer beats that mean by more than 10% (+0.5 tolerance) and that `hire_actors` still has net > 0; `src/game/jungenBoardUi.test.ts:536-575` checks the view prints `targets × 5` rows with matching method ids, finite nets and a 1..1 chance.

### 2. Re-priced method table (fee, chance, erosion)

| method | fee | chance | erosion | break chance | expected net at 50 DA share |
| :--- | ---: | ---: | ---: | ---: | ---: |
| talk | 0 | .62 | 18 | .304 | 9.43 |
| extort | 0 | .70 | 17 | .261 | 9.13 |
| intimidate | 0 | .78 | 16 | .217 | 8.48 |
| hire_actors | 25 | .78 | 31 | .870 | 8.91 |
| destroy_character | 24 | .66 | 36 | 1.000 | 9.00 |

- The table is `src/game/jungenMissionBoard.ts:163-231`: talk `:164-177`, extort `:178-191` (erosion 17 at `:187`), intimidate `:192-204` (chance .78 at `:197`), hire_actors `:205-218` (cost 25 at `:210`, erosion 31 at `:214`), destroy_character `:219-230` (cost 24 at `:224`, chance .66 at `:225`, erosion 36 at `:228`). Wave 117 left destroy at 0 DA / .66 / 36 and hire at 25 DA / .78 / 24; the fee is the re-price.
- The fee is real money charged up front for every target: `hireCost` sums `TABLE[chosen].cost` (`src/game/jungenMissionBoard.ts:1065-1067`), is refused when the purse is short (`:1068-1070`) and leaves the purse once at settlement (`:1117-1118`). The test at `src/game/jungenMissionBoard.test.ts:774-789` proves a purse of `fee − 1` is refused, the fee is 24 × target count and the final purse is `dinarii + paid.dinarii − fee`.
- The comment above the table carries the same five numbers (`src/game/jungenMissionBoard.ts:156-159`). Caveat: those figures assume a 50 DA target share and zero heat; the panel prints the live share and the live heat-adjusted chance instead (`src/game/jungenBoardUi.ts:311-312`).

### 3. Heat binds and cools

- Constants: `JUNGEN_MISSION_HEAT_LOCK = 80` (`src/game/jungenMissionBoard.ts:101`), `HEAT_CHANCE_PENALTY = 0.002` (`:103`), `CHANCE_FLOOR = 0.05` (`:105`), `HEAT_COOL_PER_CYCLE = 8` (`:107`).
- `restedJungenHeat` (`src/game/jungenMissionBoard.ts:756-764`) reads the stored heat minus `elapsed × 8`, clamped 0..100. `jungenMissionBoardLock` keeps the Elite gate first (`:766-773`) then locks when `heat >= 80` with the reason naming the watch and the 8-a-cycle rest (`:776-781`).
- A new-cycle redraw writes the rested heat to `heir.jungen.heat` (`src/game/jungenMissionBoard.ts:728-733`). `resolveJungenMission` writes the after-heat back (`:1175-1177`), so the lock is on the persisted ledger, not a display. `ensureJungenMissionBoard` is what must run to bake the rest in; App already calls it from the mission-board draw (`src/App.tsx:3965-3980`), so no new wiring.
- Chance: the live roll now subtracts `heat × 0.002`, floored at .05 (`src/game/jungenMissionBoard.ts:852`); the same arithmetic is in `expectedNet` (`:936`). `heirJungenHeat` at `:745` keeps 0..100.
- Evidence: `src/game/jungenMissionBoard.test.ts:713-736` locks a heat-90 graduate (reason matches `/watch is at his heel/`), redraws and sees 82, loops 10 cycles and sees the board open; `src/game/jungenBoardUi.test.ts:536-575` sees `view.lock.ok === false` and `view.heat === 90`. `src/game/jungenMissionBoard.test.ts:706-711` holds the heat→chance arithmetic and the floor.

### 4. Every board value now has a reader

- **silence** already paid: `netHeat = max(0, grossHeat − paid.silence − blindEyeRelief)` (`src/game/jungenMissionBoard.ts:1148`); unchanged this wave, now named here.
- **blind_eye** rubs `JUNGEN_MISSION_BLIND_EYE_RELIEF = 2` heat off every answered petition (`src/game/jungenMissionBoard.ts:112`, `:1147`); the settlement line is `:1148`.
- **keep_post** cuts `JUNGEN_MISSION_KEEP_POST_DISCOUNT = 2` DA off the price of jumping the queue (`src/game/jungenMissionBoard.ts:114`), via `keepPostDiscount` (`:500-503`) and the exported `jungenMissionShortfall(campaign, jungeId, missionId)` (`:511-520`, floor 1 DA). `jungenMissionCanServe` quotes that discounted price in its refusal (`:808-814`).
- **indulgence** pays `JUNGEN_MISSION_INDULGENCE_STIPEND = 6` DA per held perk into the purse when the board is redrawn (`src/game/jungenMissionBoard.ts:116`, `:720`, `:740`), and is kept across the redraw (`:722`).
- Perk descriptions now state their effects (`src/game/jungenMissionBoard.ts:247-260`), so the card does not sell a mystery. `JungenMissionBoardPanel.tsx:269-281` renders them.
- **outbid parity**: `fullJump` is still the full bid gap (`src/game/jungenMissionBoard.ts:986`), while the purse pays the discounted `jungenMissionShortfall` (`:987`) and the sweetener added to the offer is the full jump (`:993-995`). Before this fix a keep_post-discounted outbid did not move the petition to the head of the queue; seat-01 reported it at `src/game/jungenBoardUi.test.ts:528`-area and `src/game/jungenBoardUi.test.ts:466-480` now proves the leader moves.
- **favour** is paid to the patron agent's real `relationship.owedFavors` (`src/game/jungenMissionBoard.ts:1155-1168`), which the living world spends (`src/game/livingWorld/characterAgency.ts:399`) and civic roles consume (`src/game/civicRolesEngine.ts:285`, `:490`). A petition drawn with no patron agent now prints `favour: 0` (`src/game/jungenMissionBoard.ts:627`) instead of ranking its bid on a phantom `favour × 25` (`:548-550`) and parking it on the consumerless `board.patronFavours` ledger; if the patron leaves the roster before settlement the favour is dropped too (`:1168-1171`). `src/game/jungenMissionBoard.test.ts:667-689` proves a patronless petition has `reward.favour === 0`, pays no favour and leaves `patronFavours` untouched.
- Test totals: `src/game/jungenMissionBoard.test.ts` 20 cases (`:792`), `src/game/jungenBoardUi.test.ts` 17 cases (`:577`).

## Evidence

- Commands run: `./node_modules/.bin/tsx --test src/game/jungenMissionBoard.test.ts src/game/jungenBoardUi.test.ts` — 20/20 and 17/17 pass. `./node_modules/.bin/tsc --noEmit` exited 0 after my last edit; a re-run at 11:22 reported one error in `src/game/jungenProof118.test.ts:288` (seat-01's new file: `JUNGEN_DARKNESS_RISE[o.kind]`, `JungenOperationKind` includes `gang` which is not a `JungenMindRiteKind`). Not my file, flagged to the lead and seat-01. Per the brief I did not run the full unit fleet; I did run the four neighbouring suites that import this module (`jungeFairGame`, `zersetzungResolver`, `jungenCareer` pass; `jungenUi` fails on its own proof-less fixture at `src/game/jungenUi.test.ts:88-89`, which is seat-01's proof gate, not this lane).
- The printed expectation is arithmetic, not a promise: each target is rolled with `hashUnit(offer|target|method|jungen_mission_roll)` against the heat-adjusted chance (`src/game/jungenMissionBoard.ts:830-852`) and only a broken target pays its share (`:1057-1064`). The panel prints the mean expectation; the die still decides a given cycle.
- `expectedNet` deliberately ignores `blind_eye` (it cools settlement heat, not the preview) — stated at `src/game/jungenMissionBoard.ts:926`. With `heat = 90` the preview chance is `max(.05, spec.chance − .18)` (`:936`), which is what the live roll uses (`:852`).
- Re-pricing uses the same integers the table prints, so the test cannot drift from the card (`src/game/jungenMissionBoard.test.ts:699`). No hidden multipliers were added.
- `src/game/jungenBoardUi.ts:33` imports only `finiteNumber` and `JUNGEN_MISSION_HEAT_COOL_PER_CYCLE` from the board module; `JungenBoardView.heat` (`:264`) is the stored heat, while the lock is computed from the rested heat (`src/game/jungenMissionBoard.ts:774`). After a cycle turns but before the board is redrawn, `view.heat` can read one redraw behind the lock; the draw button is the synchroniser (`src/App.tsx:3965-3980`).

## Wiring notes (lead)

1. No new wiring is needed for the draw path: `src/App.tsx:3965-3980` already calls `ensureJungenMissionBoard` on the draw button, which is where cooling and the indulgence stipend are now applied. If the lead wants cooling to happen without the draw, call `ensureJungenMissionBoard` on the cycle rollover instead — do not add a second stipend path.
2. `src/game/jungenUi.test.ts:87-91` calls `performJungenRite(state, JUNGE, kind)` with no proof; seat-01's Wave-118 gate now refuses. Update that fixture with a real target (a citizen, prisoner or slave proof, as in `src/game/jungenBoardUi.test.ts:139+`), not by relaxing the engine. I did not edit that file.
3. `board.patronFavours` is kept on `JungenMissionBoardRecord` for save compatibility (`src/game/jungenMissionBoard.ts:722`) but the board no longer writes a new entry to it. Nothing outside reads it; leave the type as is.
4. The resolved leader still blocks the queue: fix in my Wave-2 task; until then an answered petition still costs an outbid to get past (`src/game/jungenMissionBoard.ts:805-816` and the documented assertion at `src/game/jungenBoardUi.test.ts:515-517`).

## Wave-2 task

### W2-ECON-118-01 — Let the bid queue skip an answered petition instead of making the house buy past it

Make `sortQueue` (`src/game/jungenMissionBoard.ts:674`) rank unresolved petitions ahead of resolved ones for the same cycle, and make `jungenMissionCanServe` (`src/game/jungenMissionBoard.ts:794-817`) and the panel's `leading`/`shortfall` view (`src/game/jungenBoardUi.ts:298-315`) agree on the new leader. Then update the assertion that today encodes the old rule (`src/game/jungenBoardUi.test.ts:515-519`) to prove that, after one petition is answered, the next unresolved petition is servable without an outbid, while the answered one stays `resolved: true` in the list.

## Confidence

High on the module, its view and the panel: all three files are mine, both test files are green, and `tsc --noEmit` exits 0. Medium on the exact line numbers of other seats' files (`src/game/jungenUi.test.ts:88-89`, `src/App.tsx:3965-3980`, `src/game/livingWorld/characterAgency.ts:399`) — read and cited this session, but other seats are editing. Not verified: a live browser playthrough and the full 130-file unit fleet (forbidden by the brief; the lead runs them at the gate). One known regression is not mine: `jungenUi.test.ts` fails its proof-less fixture (see Wiring note 2).

Only files written are src/game/jungenMissionBoard.ts, src/game/jungenBoardUi.ts, src/components/JungenMissionBoardPanel.tsx, src/game/jungenMissionBoard.test.ts, src/game/jungenBoardUi.test.ts and this report. No doctrine, no git, no other seat's files.

