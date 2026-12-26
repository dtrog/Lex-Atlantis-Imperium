# Wave 118 — Zersetzung Officer: 14-zersetzung-officer.md

## Verdict

READY FOR WIRING — the resolver landed and is green; it is not yet the player's experience. `src/game/zersetzungResolver.ts` (new, 706 lines) is the one table for the Junge Zersetzung: eleven techniques with their own chance, psyche hit, humiliation, influence, belief erosion and city-belief move, a school-wide per-target cycle cap, the walking ghost, the gang and the rite's belief erosion. `src/game/zersetzungResolver.test.ts` has 17 consolidated CASES, all passing; a whole-project `tsc --noEmit` run at 10:55 exited 0 (the 11:18 re-run is red only in another seat's `src/game/worldStageDirector.test.ts:283`). The old flat −40 is still what `jungeStrike` books, because the call site is seat-01's file and was not edited by this seat: `jungeTargetOps.ts:143` (`ZERSETZUNG_TRAUMA = 40`) still feeds the branches at `jungeTargetOps.ts:421`, `:440`, `:473`. The exact call is in Wiring notes (lead) below and was sent to seat-01 at 10:57; seat-01 replied that they will **not** wire it this wave (their brief keeps the strike path and the order-aware auto-seal; they want the two paths merged deliberately by the lead, and other seats' tests still assert the flat-40 numbers). So wiring is now the lead's call, not a seat-01 edit. Unverified in play: no browser or E2E run — the module has no caller yet.

## What landed

- **One technique table** `ZERSETZUNG_ROUND_TABLE` / `ZERSETZUNG_ROUND_TECHNIQUES` (`src/game/zersetzungResolver.ts:105-158`), built from the office's own `ZERSETZUNG_TECHNIQUES` and `zersetungPsycheHit()` so cost and psyche hit cannot drift from `propagandaEngine.ts:119-131,155-158`. Costs 90/70/60/80/50/75/55/65/85/95/45 and psyche hits 18/16/12/20/10/14/16/22/30/26/8 are the office's; chance, humiliation, influence, beliefErosion and belief are this wave's authored rows.

| technique | cost | psyche | chance | humil. | infl. | erosion |
|---|---|---|---|---|---|---|
| character_assassination | 90 | 18 | .50 | 30 | 14 | 24 |
| social_isolation | 70 | 16 | .58 | 16 | 10 | 16 |
| rumor_seeding | 60 | 12 | .64 | 10 | 6 | 12 |
| relationship_sabotage | 80 | 20 | .56 | 24 | 12 | 20 |
| intimidation | 50 | 10 | .72 | 8 | 8 | 10 |
| discrediting | 75 | 14 | .60 | 26 | 14 | 18 |
| dead_bird | 55 | 16 | .68 | 20 | 4 | 14 |
| pebble_counters | 65 | 22 | .60 | 22 | 6 | 16 |
| time_is_a_circle | 85 | 30 | .52 | 28 | 12 | 24 |
| hiring_actors | 95 | 26 | .48 | 26 | 16 | 22 |
| simple_sabotage | 45 | 8 | .74 | 6 | 6 | 8 |

- **`resolveZersetzung(campaign, heirId, targetId, techniqueId, opts?)`** (`src/game/zersetzungResolver.ts:413-705`): a pure CampaignState transition returning `{state, ok, message, outcome?}` with before/after for psyche, humiliation, influence and city belief, plus `ghost`, `removed`, `committed`, `darknessDelta`, `heatDelta`, `gangTurns`, `gangDarkness`, `riteSealed`, `attemptsBefore` (`:347-383`). The seed is deterministic: `hashUnit(\`${cycle}|${heirId}|${targetId}|zersetzung|${techniqueId}|${attemptsBefore}\`)` (`:470-474`); `opts.unit` exists for tests only.
- **Targets with a mind only**: a citizen in `autonomousAgents` (not the consort's agent) or a dynasty heir other than the actor (`findZersetzungTarget`, `:268-284`). Pets, beasts, the spouse and the psychiatrist are refused (`:427-433`; test `:449`). This narrows Wave 116's pet zersetzung; the resolver is the duel, torture stays the blunt instrument.
- **Per-target cycle cap = 2** (`ZERSETZUNG_TARGET_CYCLE_CAP`, `:64`), counted for the whole school from every heir's `jungen.operations` strike records with `method === 'zersetzung'` in that cycle, landed or slipped (`:304-327`, refusal `:442-448`). It is exported so lead can tune the number. The existing one-strike-per-target-per-cycle gate stays in `jungeStrike` for torture; zersetzung bypasses it by returning from the resolver branch first.
- **Humiliation** is not a new persisted field: `zersetzungHumiliationOf(campaign, targetId)` (`:289-298`) sums each recorded technique's row weight over the shared `zersetzungRecords` ledger (office and Junge records both count), capped at 100 (`ZERSETZUNG_HUMILIATION_MAX`, `:82`). Old saves need no migration and office Zersetzungen already contribute humiliation.
- **Walking ghost**: at humiliation 100 and psyche 0 (`:512`) the victim stays in the city with `psyche: 0`, `disorder: 'Walking ghost'`, `currentActivity: 'A walking ghost — seen in the street, acting on nothing.'` and reduced standing; no Asylum, no remains (`:520-534` citizens, `:557-563` heirs). Below 100 humiliation, psyche 0 still commits to the Asylum (`:535-540`, `:564-572`). `isWalkingGhost(campaign, targetId)` (`:334-338`) is the reader for consumers; **no consumer calls it yet**.
- **Gang**: `opts.gangBrotherId` must be another enrolled heir already in `heir.jungen.gang` (`:451-463`); a landed round then books `round(beliefErosion × 1.25)` on the rite (`:494-496`; +25% of 10 = 13 on intimidation), reports `gangTurns: 2`, and the brother takes 25% of the darkness reward (`:641-647`; 28 → 7 today). A slip pays the gang nothing.
- **Belief**: the city's `propagandaBelief` moves by the technique's row (`:584`) — e.g. dead_bird {fear +2, resentment +1}, intimidation {fear +2}, time_is_a_circle {fear +1, resentment +2} — and the auto-sealed zersetzung rite records this round's `beliefErosion` and the chosen `techniqueId` (`:499-504`; `jungenEngine.ts:324-325`).
- **The rest of the old strike's books, kept**: the technique's cost is charged on the attempt (`:480`), heat +8 landed / +6 slipped capped at 100 (`:607`), a `kind: 'strike'` operation with `method: 'zersetzung'` (`:610-639`), `lastStrikeCycle` and `firstDemolitionCycle`, a `ZersetzungRecord` prepended and capped at 40 (`:587-602`), the zersetzung deed (`:649-651`), the consort's grievance +6 (`:585`), and `markusBriefing` (`:668`).
- **No rank gate inside the resolver** — the caller keeps `isGraduatedJunge` (`jungeTargetOps.ts:518-524`). No doctrine edits, no git commit, no other seat's file touched.
- **Tests**: 17 CASES in `src/game/zersetzungResolver.test.ts`: table join (`:162`), simple_sabotage lands 8 not 40 (`:182`), distinct rows (`:227`), slip (`:247`), humiliation ledger/cap (`:273`), walking ghost (`:291`), Asylum at 0 (`:326`), heir target (`:348`), cycle cap (`:374`), gang (`:403`), belief (`:439`), refusals (`:449`), purse (`:468`), seeded roll (`:480`), 40-record log (`:499`), consort grief (`:514`), ghost needs both (`:523`).

## Evidence

- `./node_modules/.bin/tsx --test src/game/zersetzungResolver.test.ts` → `✔ zersetzungResolver.test.ts — 17 cases`, pass 1, fail 0 (run 10:49, re-run 10:57 after seat-01's edits landed).
- `./node_modules/.bin/tsc --noEmit` → exit 0 at 10:55 (after seat-01's and other seats' edits landed; earlier runs were blocked by other seats' files, never by mine). At 11:18 the only error is `src/game/worldStageDirector.test.ts:283` TS7053 (StrikeBeats index) in another seat's in-flight file; `src/game/zersetzungResolver.ts` and its test are clean, and the 17 cases still pass at 11:18. No caller of `resolveZersetzung` exists yet (grep at 11:18: only my two files).
- Read for the table and transitions: `src/game/propagandaEngine.ts:119-158` (techniques, psyche hits), `:72-87` (addPropagandaBelief), `:240-245` (psycheDisorder); `src/game/jungenEngine.ts:291-369` (performJungenRite, zersetzung proof at `:324-325`), `:46-47` (JUNGEN_MAX_GANG); `src/game/jungeTargetOps.ts:143` and `:421,:440,:473` (the flat −40 still live), `:507-512` (`jungeStrike` signature), `:534-541` (one-strike gate), `:577` (strike op id), `:617` (auto-rite); `src/game/types.ts:146-155` (ZersetzungRecord), `:133-137` (PropagandaBelief), `:3915-3916`; `src/game/deedsEngine.ts:37-59`, `src/game/beastLabEngine.ts:323`, `src/game/undertakerEngine.ts:19-34`, `src/game/spouseDynamics.ts:36-42,424-431`, `src/game/madchenKeeper.ts:96` (hashUnit).
- Doctrine read: `doctrine/atlantis-jungen.md:122` (Zersetzung), `:139-150` (gang, +2 turns, +25% erosion, share of darkness), `:270-277` (humiliation gauge, walking ghost). The doctrine gives no cycle-cap number; 2 is this seat's authored cap.
- Files written by this seat only: `src/game/zersetzungResolver.ts` (new), `src/game/zersetzungResolver.test.ts` (new), this report. Test-parity manifest, `App.tsx`, `PolityView.tsx`, `jungeTargetOps.ts` untouched.

## Wiring notes (lead)

1. **Seat-01 — `jungeTargetOps.ts` (the one edit that turns this on).** Import `resolveZersetzung` from `./zersetzungResolver`; widen `jungeStrike` (`jungeTargetOps.ts:507-512`) to `(campaign, heirId, targetId, method, techniqueId = 'simple_sabotage', gangBrotherId?: string | null)`; immediately after the `isGraduatedJunge` guard (`:518-524`) and before the method-table lookup insert:

```ts
if (method === 'zersetzung') {
  const r = resolveZersetzung(campaign, heirId, targetId, techniqueId, { gangBrotherId });
  if (!r.ok || !r.outcome) return { state: r.state, ok: false, message: r.message };
  const o = r.outcome;
  return { state: r.state, ok: true, message: r.message, outcome: {
    targetId: o.targetId, targetName: o.targetName, targetKind: o.targetKind, method: 'zersetzung',
    roll: o.roll, chance: o.chance, success: o.success, darknessDelta: o.darknessDelta,
    heatDelta: o.heatDelta, removed: o.removed } };
}
```

   `o.targetKind` is `'citizen' | 'heir'`, assignable to `JungeStrikeTargetKind`. Because the branch returns before `:534`, the old one-strike gate no longer applies to zersetzung (the resolver's cap of 2 replaces it); torture keeps it. The `ZERSETZUNG_TRAUMA` branches become dead for zersetzung. Keep the rank guard in `jungeStrike`: the resolver does not gate rank. Sent to seat-01 at 10:57; seat-01 replied that they will not wire this wave and that the merge is lead's call. Two things the lead should know before using the call: (a) seat-01's order-aware `performJungenRite` (`jungenEngine.ts:70`, `JUNGEN_RITE_ORDER = ['zersetzung', 'torture', 'interrogation', 'splicing']`) will only seal zersetzung when it is the next unsealed rite — zersetzung is first, so a fresh ledger seals as my tests show; if the zersetzung rite is already sealed, `sealed.ok` is false and the resolver books only the 10 darkness (no 18 rise) with `riteSealed: false`, which is the honest result; (b) the resolver's cap is 2 attempts per target per cycle school-wide, replacing the one-strike `lastStrikeCycle` gate at `jungeTargetOps.ts:534-541` for zersetzung — if the lead wants the old one-strike rule instead, set `ZERSETZUNG_TARGET_CYCLE_CAP = 1` in `zersetzungResolver.ts:64` (the cycle-cap test at `zersetzungResolver.test.ts:374` asserts 2 and would need the same edit).
2. **Tests seat-01 must update when wiring**: `src/game/jungeFairGame.test.ts:283-325` (expects flat −40 at ~`:318`, affinity −6, belief {trust −1, resentment 1}, 'zersetzung never removes'), and `:345-360` (pet zersetzung is now refused by the mind-only target rule; torture is the pet option). I did not run or edit those files.
3. **UI (lead)**: do not keep a technique-less call. `ZERSETZUNG_ROUND_TECHNIQUES` gives the eleven rows (id, name, cost, psycheHit, chance, humiliation, influence, beliefErosion, belief) for a technique picker shown before the scene; pass the chosen `techniqueId` and `gangBrotherId` (from `heir.jungen.gang`) into `resolveZersetzung`; render `outcome.humiliationBefore/After`, `outcome.ghost`, `outcome.beliefErosion`, `outcome.gangTurns`, `outcome.riteSealed` so the gauge, gang and belief actually read back to the player. There is still no dedicated Zersetzung UI in this wave (see Wave-2 task).
4. **Ghost enforcement (lead / the tick owners)**: `isWalkingGhost(campaign, id)` is exported but no tick, mission or activity writer calls it yet. Until civic life / mission assignment skips these agents (or keys off `disorder === 'Walking ghost'`), 'remains in the city but does not act' is only a label on the agent. The resolver sets `currentActivity` to the ghost string and `disorder` to `'Walking ghost'` for exactly that reader.
5. **Office path not rewired**: `applyZersetzung` in `propagandaEngine.ts:396-577` still uses its flat technique-based loyalty/psyche path; that is deliberate (it already reads technique psyche hits) and its records now feed `zersetzungHumiliationOf`. If lead wants one resolver for office and Junge, that is a separate change in that file.

## Wave-2 task

### W2-ZERSETZUNG-118-01 — Stage the eleven-technique Zersetzung duel on the citadel camera with humiliation gauge, gang turns and the walking ghost

Replace `jungeStrike`'s zersetzung shortcut with `resolveZersetzung` (the call is in Wiring notes), then build the doctrine's street dialogue of 20–40 lines: the player picks one of `ZERSETZUNG_ROUND_TECHNIQUES` before the scene, a brother in `heir.jungen.gang` adds 2 turns and +25% erosion on screen, the humiliation gauge moves from hand-written lines, and a target at humiliation 100 / psyche 0 is shown as a walking ghost that ticks and missions skip. Add the citizen/heir path tests and the citadel camera shot to the existing gate.

## Confidence

High on the module's mechanics and green checks: the table join, refusal order, state transitions and ledger effects are asserted by 17 deterministic cases and the whole-project typecheck exits 0. Medium on the balance numbers (chance, humiliation, influence, erosion, cap 2): they are authored, not playtested. Low on in-play impact until seat-01 wires the call: today a player calling `jungeStrike(..., 'zersetzung')` still gets the flat −40 documented in the Verdict.

Only files written are this report, src/game/zersetzungResolver.ts and src/game/zersetzungResolver.test.ts. No doctrine edits, no git commit.
