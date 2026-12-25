# Wave 115 — Crime & Simulation: The Jungen Mission Doctrine

Seat: Crime & Simulation (review only). Question: what does the Jungen doctrine promise
(blackmail, slander, gang recruitment, provocateur runs, asylum work), which of it is missing from
the game, and what is the right staged rollout?

## Verdict

**FAIL for the shipped player loop; conditional pass for the engine.** Grade: **D+**.

The Jungen mission board is a well-built, deterministic, fully tested engine — and no player can
reach it. It is imported by nothing that renders, and a save/load silently deletes it. Four of the
doctrine's promised behaviours (gang recruitment, four mind rites, Zersetzung dialogue, asylum
commitment) have no gameplay implementation at all; a fifth (blackmail) is a method name that never
moves a coin from the target.

- **Works:** `jungenMissionBoard.ts` — 5 methods, 4 patron classes, 12 authored errands, seeded
  determinism, pure state, 15 passing tests (14+11+15+12+4 = 56 logical cases across the five Jungen
  suites green).
- **Unreachable:** zero UI/App/engine imports of `jungenMissionBoard`; the only production importer
  is `jungeTargetOps.ts:31` for `heirJungenHeat`. `PolityView.tsx:4910-4916` mounts the Jungen panel
  with four props and no mission surface.
- **Erased on load:** `normalizeJungenRecord` (`saveSystem.ts:1557-1571`) does not carry
  `missionBoard`; measured round-trip drops it (`missionBoard? false`), resetting resolutions,
  perks, sweeteners and patron favours — and thus re-opening the same paid petition in the same
  cycle.
- **Measured economy (8 cycles, one graduate, `destroy_character` on every target):** 719 DA paid,
  0 coins earned by any target from extortion, heat climbs 0→100 and then stops meaning anything,
  darkness clamps at 100 from cycle 3 while payouts continue (87, 68, 113, 75 DA in cycles 4–7 at
  heat 100).

## Evidence inspected

- `doctrine/atlantis-jungen.md` (497 lines) — mission board :150-172, targets :178-185, patronage
  :187-191, levers :199-208, seizure :74-87, four rites :116-127, gang :129-148, eleven techniques
  :258-266, humiliation :269-275, street combat :281-297, torture :299-313, interrogation
  :319-337, splicing :339-357, graduation :359-374.
- `doctrine/zersetzung-and-propaganda.md` (99 lines) — eleven techniques :25-41, shadowmath :41-43,
  foreign infiltration :62-64, blackmail ledger :79, interrogation :81-83.
- `src/game/jungenMissionBoard.ts` (1092 lines) — types/constants :52-100, method table :131-201,
  perks :210-226, errands :254-346, reward bands :356-381, seed :446-448, targets :551-556,
  generate :595-605, lock :684-695, canServe :708-730, outcome :752-805, outbid :815-856,
  resolve :881-1092 (heat :1015-1017, favour :987-1012, perks :1038, rival influence :974-985).
- `src/game/jungenEngine.ts` (416 lines) — consts :33-45, graduation :124-128 / :176-237, enroll
  :140-160, seizure :323-416; `src/game/jungeTargetOps.ts` (453 lines) — split :84-114, strike
  :341-453, apply :286-332; `src/game/jungenOperations.ts` (191 lines, vice doses only).
- `src/components/JungenOperationsPanel.tsx` (303 lines), `src/components/SchoolStrikePanel.tsx`
  (269 lines), `src/components/PolityView.tsx:4896-4920`, `src/App.tsx:3870-3960`, `src/game/saveSystem.ts:1460-1580`, `src/game/types.ts:600-760`,
  `src/game/strategyEngine.ts:96,4833`, `docs/gamedev-team/wave-113/01-jungen-board.md`.
- **Commands run:** `./node_modules/.bin/tsx --test` on the five Jungen suites (all pass, 56
  logical cases); grep census (production importers of `jungenMissionBoard`; `missionBoard` in
  `saveSystem.ts` → 0; `JUNGEN_MAX_GANG` → declaration only; `provocateur` in `doctrine/` → 0;
  `mindRites`/`asylumInmates` writers in `jungen*` → none); a throwaway `/tmp/w115_econ.ts` harness
  (outside the repo) calling `ensureJungenMissionBoard` + `resolveJungenMission` for 8 cycles and
  `normalizeJungenRecord` on the result.
- **Not run (hence Unverified):** full `npm test`, `npm run lint`, build, any browser/E2E, the
  real save→load path in a browser.

## Doctrine → code ledger

| Doctrine promise | Anchor | What ships | Reachable in play? | Gap |
|---|---|---|---|---|
| Talk / Zersetzung | `atlantis-jungen.md:157` | board method `talk` (`jungenMissionBoard.ts:132-145`); separate strike button, 60 DA, 55% (`jungeTargetOps.ts:89-99`) | strike only | no 3D dialogue, no 11-technique picker, no humiliation gauge, no informant recruitment |
| Extort / blackmail | `atlantis-jungen.md:159-160`; `zersetzung-and-propaganda.md:79` | board method `extort` (`jungenMissionBoard.ts:146-158`): cost 0, 70%, erosion 12, fear +1, deed `theft` | no | never moves the target's coins; no secret held as leverage |
| Intimidate | `atlantis-jungen.md:161` | `jungenMissionBoard.ts:160-172` | no | engine only |
| Hire actors | `atlantis-jungen.md:162` | `jungenMissionBoard.ts:173-186`, 25 DA per target | no | engine only |
| Destroy character | `atlantis-jungen.md:163` | `jungenMissionBoard.ts:187-200`, belief shift | no | engine only |
| Slander in the baths | `atlantis-jungen.md:182,207` | errand premise `baths` (`jungenMissionBoard.ts:338-344`) + generic methods | no | no per-target reputation/claim state; belief is city-wide only |
| Gang recruitment | `atlantis-jungen.md:129-148` | `JUNGEN_MAX_GANG = 4` (`jungenEngine.ts:44`, unused), `gang: []` init (`jungenEngine.ts:157`), read for seizure victim (`jungenEngine.ts:323-329`) | no | no writer, no CTA, no two-gang rule, no mission benefit |
| Provocateur runs | not in Jungen doctrine (`provocateur` = 0 hits in `doctrine/`) | — | n/a | not a Jungen promise; nearest is `operativeEngine` sleepers — do not invent scope |
| Asylum work | `atlantis-jungen.md:74-87,165-172` | errand `asylum_relative` text (`jungenMissionBoard.ts:294-299`) | no | no `asylumInmates` write from any `jungen*.ts`; targets are generated names; seizure writes a chronicle entry only |
| Four mind rites | `atlantis-jungen.md:116-127,359-363` | `mindRites: {}` at enroll; four `◇ unsealed` chips (`JungenOperationsPanel.tsx:159-177`) | chips visible | nothing seals them; graduation checks `trainingCycles >= 4` only |
| Patronage favour | `atlantis-jungen.md:187-191` | favour → agent `owedFavors` (`jungenMissionBoard.ts:992-1008`), else `board.patronFavours` (`:1010`) | no | agent favour has live consumers; fallback `patronFavours` is never read |
| Perks | `atlantis-jungen.md:187-191` | `perksNext` (`jungenMissionBoard.ts:1038`), labels `:210-226` | no | `blind_eye` / `keep_post` / `indulgence` have no gameplay effect anywhere |
| Heat | `atlantis-jungen.md:199-208` | written at `jungeTargetOps.ts:396` and `jungenMissionBoard.ts:1016`; clamped 0–100 | shown | never read for exposure, decay or consequence (strategy tick `strategyEngine.ts:4833` touches only training + seizure) |

## What is strong (keep)

- **Seeded, pure, boring in the right way.** Every roll re-derives from
  `${offer.id}|${target.id}|${method}` (`jungenMissionBoard.ts:752-805`) and the queue from
  `${jungeId}|${cycle}|jungen_mission_board` (`:446-448`); state is cloned, not mutated, so tests
  are exact and saves can be small.
- **Authored errands mirror the doctrine's own examples** — jealous spouse, adulterating spouse,
  family member to the asylum, name slandered in the baths (`jungenMissionBoard.ts:280-299,338-344`).
  This is real writing, not filler.
- **Ledgers, not a parallel economy.** Payouts go through the existing `dinarii`, darkness, deeds
  (`recordDeed`), `addPropagandaBelief`, and rival-faction influence (`:960-985`) — the council
  rival losing 3 influence per broken target is a real sink.
- **Patronage is a market, not a menu.** Four patron classes with bid weights 25/10/40
  (`:72-77`), first-come lock (`:684-695`), and an outbid that costs exactly the shortfall
  (`:815-856`).
- **The favour path when a patron is a roster agent lands in `owedFavors`**, which has live
  consumers (`src/game/livingWorld/characterAgency.ts:369,399` "Favour Called";
  `civicRolesEngine.ts:490`).
- **The Wave-115 two-method split is real in the right places:** `jungeTargetOps.ts:84-114`
  exposes only Zersetzung and Torture for the Junge school, and `SchoolStrikePanel.tsx:48-53`
  renders the split — only the copy is stale.

## Findings

Severity: P0 = breaks the play loop / loses state; P1 = promised mechanic absent or consequence-free;
P2 = correctness or legibility.

| ID | Sev | Finding (evidence → impact) |
|---|---|---|
| C-01 | P0 | **Mission board is unreachable.** `jungenMissionBoard.ts:595-605` has zero component/App imports; the only production importer is `jungeTargetOps.ts:31` (`heirJungenHeat`); `PolityView.tsx:4910-4916` passes no mission props. Five methods, 12 errands, patronage and outbidding are dead code from the player's chair. |
| C-02 | P0 | **Save drops `missionBoard`.** `normalizeJungenRecord` returns at `saveSystem.ts:1557-1571` without `missionBoard` (0 hits in the file); measured round-trip `missionBoard? false`. Resolutions/perks/sweetener/patronFavours are lost, and because the queue re-derives deterministically for the same `(jungeId, cycle)`, a reload re-opens the already-answered leading petition — repeat the measured 100–145 DA payout in one cycle. Exploit + data loss. |
| C-03 | P1 | **Only one petition is ever answerable per cycle.** After the leader is resolved it stays `queue[0]`; `jungenMissionCanServe` (`jungenMissionBoard.ts:708-730`) refuses every other offer as "not the leading petition". The board advertises 4 petitions but the other three are permanently locked that cycle. Either advance past resolved leaders or say so in the heading. |
| C-04 | P1 | **Heat is a dead end.** Written at `jungenMissionBoard.ts:1015-1017` and `jungeTargetOps.ts:396`, clamped, displayed — and never consumed. Measurement: heat 0→47→77→95→100 by cycle 4 of eight `destroy_character` petitions, then stays 100 while 87/68/113/75 DA still arrive. No exposure roll, no authority response, no decay. Crime has a price label with no price. |
| C-05 | P1 | **Perks and fallback favours are never spent.** `perksNext` (`jungenMissionBoard.ts:1038`), `board.patronFavours` (`:990,:1010`) are written and read by nothing (`:737` only prints labels). `blind_eye`, `keep_post`, `indulgence` (`:210-226`) grant no effect; only the agent-`owedFavors` path is real. |
| C-06 | P1 | **Gang recruitment is absent.** `JUNGEN_MAX_GANG = 4` (`jungenEngine.ts:44`) is declared and unused; `gang` is initialised to `[]` (`:157`) and read only to pick a seizure victim (`:323-329`). No writer, no lineage-card CTA, no one-gang rule, no +2 turns/+25% erosion or street-ally benefit. `atlantis-jungen.md:129-148` describes a shipped-looking feature that does not exist. |
| C-07 | P1 | **The four mind rites are never sealed.** `mindRites` is only `{}` at enroll and normalised; `jungenGraduationReady` (`jungenEngine.ts:124-128`) and `stepJungenTraining` (`:211-237`) count `trainingCycles >= 4` only; the code comment at `:227-237` admits the rites "will be required … when those verbs are wired". The panel (`JungenOperationsPanel.tsx:159-177`) renders four `◇ unsealed` chips forever, while its own copy promises "Every rite raises his darkness". |
| C-08 | P1 | **Asylum work is text only.** `asylum_relative` is a name in the errand table (`jungenMissionBoard.ts:294-299`); targets are generated names (`:551-556`); no `jungen*.ts` writes `asylumInmates`; `broken` only sets `removed:false` (`:805`) and the shadow seizure (`jungenEngine.ts:367-390`) writes a record + chronicle, never a victim. Compare `operativeEngine.ts:313-341`, which does commit agents. Doctrine promises "sent to the Asylum a husk" and "tortured to death" (`atlantis-jungen.md:74-87`). |
| C-09 | P2 | **Extort never empties a purse.** `jungenMissionBoard.ts:146-158` costs 0, pays the standard favour/silence reward on a break, adds fear +1 and deed `theft`; no target coin is touched and no secret is stored as leverage. The +180 DA blackmail ledger (`zersetzung-and-propaganda.md:79`) belongs to the foreign-faction system and does not cover this. |
| C-10 | P2 | **Slander has no state.** It exists as an errand premise (`jungenMissionBoard.ts:338-344`) and generic belief erosion; nothing tracks a named slander against a target, and the eleven Zersetzung techniques (`zersetzung-and-propaganda.md:25-41`) do not exist as choices. |
| C-11 | P2 | **Stale copy contradicts the Wave-115 split.** `SchoolStrikePanel.tsx:240-242` (and header `:9-10`) and `JungenOperationsPanel.tsx:249-250` still say "Four methods answer: assassinate, Zersetzung, torture, humiliate" although the Junge school now renders only Torture and Zersetzung (`SchoolStrikePanel.tsx:48-53`). State the two-method split in both places. |
| C-12 | P2 | **A strike on the psychiatrist changes nothing.** `applyStrikeSuccess` (`jungeTargetOps.ts:286-332`) branches for citizen/heir/spouse/pet/beast but has no `psychiatrist` branch; `removed` is always `false` (`:331`). Striking the hired psychiatrist still books darkness, heat, deed and an operation record — the model of "anyone is fair game" is bookkeeping, not effect. |
| C-13 | P2 | **Do not add "provocateur runs" to Jungen scope.** `provocateur` appears nowhere in `doctrine/`; the only adjacent machinery is `operativeEngine` sleepers/foreign infiltration. Treat the brief's mention as a prompt to check, not a backlog item. |

## Staged rollout

1. **Stage 0 — keep what exists.** `jungenMissionBoard.ts` + its 15 tests are the strongest part of
   the Jungen build; do not rewrite the engine or rebalance the method table in this wave.
2. **Stage 1 — Wave 2, one task: make the board real and durable** (expose + persist; no new
   mechanics). Until this ships, nothing else in this review is observable by a player.
3. **Stage 2 — close the loop, one axis per wave:** heat exposure/decay and consequence; apply
   perks and consume `patronFavours`; make broken targets permanent (and, with the asylum facility
   that already exists in `operativeEngine`, commit them); gang recruitment — a `setJungenGang`
   writer with max 4, the one-gang rule, a lineage-card call-to-action and the in-mission boost.
4. **Stage 3 — depth:** four graded rites that actually write `mindRites` and gate graduation;
   the Zersetzung dialogue overlay with the eleven techniques and humiliation gauge; then
   interrogation/torture/splicing. Only after that add per-target slander state and a blackmail
   leverage token. Provocateur runs stay out unless `atlantis-jungen.md` gains a paragraph for them.

## Wave-2 task

### W2-CRIME-115-01 — Wire the Jungen mission board into play and persist it

**Goal.** A Junge · Elite can open the Polity view, see the cycle's four petitions, outbid a patron,
resolve the leading petition with a method per target, and still have that state after save/load.

**Files.**
- `src/components/JungenOperationsPanel.tsx` — a Mission Board card inside the existing Jungen
  panel (below the rite chips): cycle heading, petition cards in queue order with errand title,
  patron, target list, per-target method select over the five `JUNGEN_MISSION_METHODS`, reward
  line, bid/outbid state. No new route, no new top-level screen.
- `src/components/PolityView.tsx` (~4910) — two optional props for resolve and outbid, forwarded
  to the panel; `src/App.tsx` (~3900) — handlers mirroring `onTreatJungen`, calling
  `jungenMissionQueue` / `outbidJungenMission` / `resolveJungenMission` on the current campaign
  through the existing `jungeTargetOps` pattern.
- `src/game/saveSystem.ts` — carry `missionBoard` through `normalizeJungenRecord` (current
  `:1557-1571`) with a bounded normaliser: cycle integer ≥ 0, offers array capped at
  `JUNGEN_MISSION_BOARD_OFFERS`, methods restricted to the five ids, perks restricted to the three
  labels, `patronFavours` finite non-negative integers, unknown/malformed → `undefined` (board
  regenerates). No new persisted fields beyond the one already typed at `types.ts:630-631`.
- `src/components/SchoolStrikePanel.tsx:240-242` and its `:9-10` comment,
  `src/components/JungenOperationsPanel.tsx:249-250` — replace the stale "four methods" sentence
  with the school-specific two-method wording.
- Tests: extend `src/game/jungenMissionBoard.test.ts` with the save round-trip and
  refused-second-resolve cases (or add one focused test file); refresh
  `scripts/test-parity-manifest.json` through the normal wave path (owner: lead). One new focused
  browser E2E under `tests/e2e/` for the panel.

**Acceptance (all must be demonstrable).**
1. With a Junge · Elite campaign, the Polity view shows 4 petitions in queue order, each with
   title, patron, targets and a reward line; only the leader has an enabled Resolve control, the
   others show the shortfall and an Outbid control; a non-graduate or non-Jun Academy viewer sees
   the lock reason, not a broken button.
2. Outbid deducts the exact shortfall shown by `jungenMissionCanServe`, reorders the queue, and
   refuses when `dinarii` is short.
3. Resolving the leader with a method for every target calls `resolveJungenMission`, and the
   campaign re-renders with dinarii, darkness, heat, deeds and belief moved by the engine's
   numbers. After resolution the panel shows either the next leader or an explicit "board closed
   for this cycle" state — no other petition is left silently unservable.
4. A `JSON.parse(JSON.stringify(campaign))` round-trip through `normalizeJungenRecord` preserves
   `missionBoard` (cycle, offers, resolutions, perks, patronFavours, sweetener). A second resolve
   of the same mission after normalisation is refused with "already been answered". Garbage
   `missionBoard` (string, empty object, wrong method ids) normalises to `undefined`, never throws.
5. `./node_modules/.bin/tsx --test src/game/jungenMissionBoard.test.ts` (plus any added suite) is
   green, `npm run lint` is clean, the new E2E passes, and test-parity stays green after the
   manifest refresh.

**Out of scope.** Heat consequences/decay, applying perks or spending `patronFavours`, gang
recruitment, sealing rites, asylum commits, the Zersetzung dialogue overlay, balance changes to
the method table or reward bands, a new dashboard route or a second Jungen screen. Keep the
engine's numbers and seeds untouched so the existing 15 tests remain valid evidence.

**Next after this (runner-up, one at a time).** `W2-CRIME-115-02` — close the consequence loop:
heat exposure and decay, apply perks (`blind_eye`, `keep_post`, `indulgence`), consume
`patronFavours`, persist broken-target outcomes (including asylum commits where the facility
exists). `W2-CRIME-115-03` — gang recruitment + the four rites + the Zersetzung dialogue. Do not
merge these into the wiring task.

## Confidence

- **High** that the mission board is unreachable and that `normalizeJungenRecord` drops it —
  grep census plus a direct function-call round trip, both reproducible in seconds.
- **Medium-high** on the economy numbers: one seeded graduate, one cycle profile, eight cycles,
  the `destroy_character` method on every target, worked in a throwaway script outside the repo,
  with `checkJungenShadowSeizure` deliberately not invoked so darkness-100 runs continue. Different
  methods or a shadow seizure would change the tail; the direction (heat caps out, payouts keep
  coming, extortion moves no coins) is a property of the code, not the sample.
- **Unverified:** full `npm test`, `npm run lint`, the production build, any browser or E2E run,
  the real browser save→load path (`normalizeJungenRecord` was exercised in isolation, not through
  an autosave reload), long-run balance beyond eight cycles, and whether another seat has already
  queued the missing wiring. No E2E fixture for the Jungen panel was inspected.

---

_Read-only review. Only file written is this report. No app/tests/git changes; the measurement harness ran from `/tmp` outside the repository._