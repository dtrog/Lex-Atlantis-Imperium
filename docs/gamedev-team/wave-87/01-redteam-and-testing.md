# Wave 87 — Redteam + Testing Review

Seat 01 · **Redteam + Testing** · review only. Scope: the new Mädchen blood-rite ladder, Chancery veil, arena verdict/settlement, asylum, heirs and the save normalizers. Source read at HEAD `ba28d8e` plus the Wave 87 working tree (21:42–21:56). I ran no tests, no build and no E2E (18 seats concurrent).

## Verdict

**No P0 found. Two P1s make the newest Mädchen content either permanently locked or effectively unreachable, one P2 makes the new settlement dedupe a no-op, and the save seam is untested.**

- **P1 — heat never cools.** `madchenOperationReadiness` locks every covert operation at heat ≥ 80 and tells the player to "lie low in the arena until the Vigiles forget" ([madchenOperations.ts:176](../../../src/game/madchenOperations.ts#L176)); no code path ever lowers `madchen.heat`. A 3-operation success chain lands on 39 (the docs' own number), three failures add 42 → 81 → the ladder is dead for that heir forever.
- **P1 — the Nomen Indictum gate needs a state normal play does not produce.** Eligibility needs `graduated === true` **and** `firstBloodCycle === campaign.cycle` ([chanceryVeil.ts:110-116](../../../src/game/chanceryVeil.ts#L110-L116)); graduation needs four blood rites ([madchenEngine.ts:148-152](../../../src/game/madchenEngine.ts#L148-L152)) that come from later wins. The browser proof hides this by seeding a hand-made "graduated this cycle" save ([chancery-veil.mjs:130-132](../../../tests/e2e/chancery-veil.mjs#L130-L132)). Only a same-cycle sprint (all four drills already banked, then four rites before the cycle ends) can ever open the offer.
- **P2 — the "stable settlement id" is random.** `buildCombatOutcome` mints `globalThis.crypto.randomUUID()` on every call ([combatEngine.ts:3385](../../../src/game/combatEngine.ts#L3385)) and never stores it on the combat before settlement. `handleConcludeCombat` has no re-entry guard ([App.tsx:1900-1901](../../../src/App.tsx#L1900-L1901), [:1922](../../../src/App.tsx#L1922), [:1977](../../../src/App.tsx#L1977)). The `lastBoutId` dedupe ([madchenBloodRites.ts:132](../../../src/game/madchenBloodRites.ts#L132)) is therefore a same-outcome-object guard, not a same-bout guard.
- **Seam test debt, not general test debt.** The blood-rite and Chancery engine suites are substantial, but `saveSystem.test.ts` (1,579 lines) has zero matches for `madchen`, `bloodRites` or `chancery`; neither new ledger is taken through save → reload → continue, and the only Chancery browser proof starts from a seeded state it cannot reach by playing.
- **What is already strong:** the `victim.gender` path was fixed at source, the humiliation shock is correctly one-sided and one-shot, first-blood eligibility is produced only by the male Unterkind bout, and the graduation helpers are guarded. Details under the table.

## Evidence inspected

- [CLAUDE.md](../../../CLAUDE.md) (architecture, save compatibility, test commands), [docs/gamedev-team/README.md](../../../docs/gamedev-team/README.md), [LEARNINGS.md](../../../docs/gamedev-team/LEARNINGS.md) (last ~80 lines), [REPORT_TEMPLATE.md](../../../docs/gamedev-team/REPORT_TEMPLATE.md).
- [docs/civic-life-and-quarter.md](../../../docs/civic-life-and-quarter.md), [docs/civic-art-direction.md](../../../docs/civic-art-direction.md), [docs/arena-humiliation-verdict.md](../../../docs/arena-humiliation-verdict.md), [docs/madchen-first-blood-to-knife.md](../../../docs/madchen-first-blood-to-knife.md).
- [src/game/madchenOperations.ts](../../../src/game/madchenOperations.ts) (readiness, chance, victory hook, heat writes), [madchenEngine.ts](../../../src/game/madchenEngine.ts) (enrol, training, graduation), [madchenBloodRites.ts](../../../src/game/madchenBloodRites.ts) (defs, record, view), [chanceryVeil.ts](../../../src/game/chanceryVeil.ts) (eligibility, offers, seal/decline, expose, step).
- [src/game/strategyEngine.ts](../../../src/game/strategyEngine.ts) diffs: spectator Mädchen win branch ~:3842–3875, `advanceGlobalCycle` ~:4607; [src/game/combatEngine.ts](../../../src/game/combatEngine.ts) (spectator bout, humiliation shock, outcome build ~:3384); [src/App.tsx](../../../src/App.tsx) `handleConcludeCombat` 1899–1977, spectator launch ~1277–1448.
- [src/game/saveSystem.ts](../../../src/game/saveSystem.ts) normalizers (1383–1384) and [types.ts](../../../src/game/types.ts) `SpectatorBout`/`DynastyHeir.madchen`/`SpectatorVerdict` (2589).
- [src/game/arenaTraining.ts](../../../src/game/arenaTraining.ts), [officePractices.ts](../../../src/game/officePractices.ts) (`psychWardTally`), [asylumWard.ts](../../../src/game/asylumWard.ts), [benevolenceEngine.ts](../../../src/game/benevolenceEngine.ts) `dischargeInmate`/`rehabilitateInmate`.
- [civicRoleEngine.ts](../../../src/game/civicRoleEngine.ts) trust dividend, [raceEngine.ts](../../../src/game/raceEngine.ts) hazard-death clean-up, [eugenicsEngine.ts](../../../src/game/eugenicsEngine.ts), [lifeSimEngine.ts](../../../src/game/lifeSimEngine.ts), [spectacleInterventions.ts](../../../src/game/spectacleInterventions.ts) (`spectacleVerdict` 760–870).
- Tests: [madchenEngine.test.ts](../../../src/game/madchenEngine.test.ts), [madchenOperations.test.ts](../../../src/game/madchenOperations.test.ts), [madchenBloodRites.test.ts](../../../src/game/madchenBloodRites.test.ts), [chanceryVeil.test.ts](../../../src/game/chanceryVeil.test.ts), [arenaTraining.test.ts](../../../src/game/arenaTraining.test.ts), [wardReadback.test.ts](../../../src/game/wardReadback.test.ts), [arenaRetinueDeath.test.ts](../../../src/game/arenaRetinueDeath.test.ts), [saveSystem.test.ts](../../../src/game/saveSystem.test.ts) (grep only).
- E2E: listing of `tests/e2e/*.mjs`; [chancery-veil.mjs](../../../tests/e2e/chancery-veil.mjs) fixture lines 130–132; [madchen-blood-rites.mjs](../../../tests/e2e/madchen-blood-rites.mjs); [madchen-arena-gameplay.mjs](../../../tests/e2e/madchen-arena-gameplay.mjs); [asylum-discharge.mjs](../../../tests/e2e/asylum-discharge.mjs); [asylum-twin-care.mjs](../../../tests/e2e/asylum-twin-care.mjs).
- `git log --oneline -20`, `git status --short`, `git diff --stat`, and the per-file diffs of the files named above.
- Peer reports [15-propagandist.md](./15-propagandist.md) and [03-player-psychology-personas.md](./03-player-psychology-personas.md) read for format only; none of their claims are repeated here.

### Method and limits

- Read-only: `git status --short`, per-file `git diff`, `git log --oneline -20`, `ls tests/e2e/*.mjs`, `grep` for the inverse paths (`heat`, `bloodRites`, `chancery`), then line-numbered reads of the current files.
- No browser, server, test runner or build was started; no runtime fact and no pass count is claimed.
- Grep was used to prove absence (for example, no heat writer subtracts). Absence of a match is the evidence, not a runtime observation.
- `dist/` and generated artifacts were not compared; this is a review of TypeScript source only.
- Older systems were checked only at their Wave 87 touch points (ward readback, discharge, race hazard cleanup).
- `git diff` was read for the files listed above; untracked new files were read whole where their size allowed.
- The two peer reports were skimmed for the expected report shape only; no findings were copied from them.
- Nothing was left running: no job, server, watcher or background process was started by this seat.
- Line numbers are 1-based and current at 21:56; the tree was still being edited by other seats, so re-read a cited line before patching.

## Findings

Severity reads: P0 = break / data loss / live exploit; P1 = a shipped subsystem locked or reachable only by contrivance; P2 = a correctness guard or coverage seam. Every row is source-read only — what was and was not executed is in Confidence.

| ID | Sev | Evidence (`file:line` or exact copy) | Impact / repro | Recommended fix |
|---|---|---|---|---|
| RT-01 | P1 | [madchenOperations.ts:176](../../../src/game/madchenOperations.ts#L176): `if (madchenHeat(heir) >= MADCHEN_OPERATION_HEAT_LOCK) return fail('Heat is too high. Let her lie low in the arena until the Vigiles forget.');` — lock 80 (:18); heat is written only at :222 and [chanceryVeil.ts:289](../../../src/game/chanceryVeil.ts#L289) (both add, both clamp); `stepMadchenTraining` ([madchenEngine.ts:122](../../../src/game/madchenEngine.ts#L122)) never touches heat. | After a successful Sabotage → Bombing → Assassination chain heat = 4 + 10 + 25 = 39 (matches the doc). Three failures add 14 each → 81. From then on every operation returns `ok:false` with the "lie low" line, and no action, cycle step or item exists that lowers heat. A player can pay 150 DA for the ladder and be locked out permanently. The doc repeats the same promise ("Heat 80 locks the cell"). | Add a relief: e.g. each `advanceGlobalCycle` removes N heat (8–12), or a single "lie low" action spends one cycle and zeroes heat. Clamp 0–100. Unit test: fail an op past 80, advance a cycle, assert `madchenOperationReadiness(...).ok === true`; assert heat never goes below 0. Update the doc with the exact rule. |
| RT-02 | P1 | [chanceryVeil.ts:110-116](../../../src/game/chanceryVeil.ts#L110-L116): `if (!heir.madchen.enrolled || !heir.madchen.graduated) return { eligible: false, reasons: [NOT_GRADUATED] };` then `if (num(heir.madchen.firstBloodCycle) !== num(campaign.cycle)) … NOT_THIS_CYCLE`; same gate again in `chanceryVeilOffers` (:269) and in :139. Graduation needs all four rites ([madchenEngine.ts:148-152](../../../src/game/madchenEngine.ts#L148-L152)); `firstBloodCycle` is set once ([madchenOperations.ts:110-123](../../../src/game/madchenOperations.ts#L110-L123)). Browser fixture [chancery-veil.mjs:130-132](../../../tests/e2e/chancery-veil.mjs#L130-L132): `trainingCycles: 4, graduated: true, firstBloodCycle: 5` at cycle 5. | Normal order: first blood cycle N → win the three later rites (bloodlust 30/45/60 plus slay/humiliation counts, [madchenBloodRites.ts defs](../../../src/game/madchenBloodRites.ts)) → Elite in a later cycle → `firstBloodCycle` (N) never equals `cycle` → `chanceryVeilOffers()` is always empty. Reachable only if all four drills are banked before the first blood and the whole ladder is finished inside one cycle. The new panel can therefore be unreachable in ordinary play. | Tie eligibility to the event, not the flag: let an enrolled, non-graduated Mädchen with a first blood this cycle receive the offer (graduation can follow), or record a `veilOfferCycle` when first blood is set and accept `cycle <= firstBloodCycle + 1`. Unit test the natural order (enrol → 4 cycle drills → first blood → assert offer) and the expiry. |
| RT-03 | P2 | [combatEngine.ts:3384-3385](../../../src/game/combatEngine.ts#L3384-L3385): `boutId: state.spectatorBout.boutId ?? globalThis.crypto.randomUUID()`; [App.tsx:1900-1901](../../../src/App.tsx#L1900-L1901) reads `combat` from the closure and has no in-flight guard, :1922 applies, :1977 does `setCombat(null)` (async). Dedupe: [madchenBloodRites.ts:132](../../../src/game/madchenBloodRites.ts#L132): `if (boutId && record.lastBoutId === boutId) return campaign;`. | `buildCombatOutcome` on the same CombatState twice yields two UUIDs, so both settlements pass `lastBoutId` and count a second rite; `applyCombatOutcome` also pays the win twice. Repro from source: call `buildCombatOutcome(combat, campaign)` twice before any state commit and compare `spectatorBout.boutId`. Test [madchenBloodRites.test.ts:78](../../../src/game/madchenBloodRites.test.ts#L78) only asserts one call yields a non-empty id. | Mint `boutId` once when the spectator bout is created or persist it on the CombatState before settlement; derive it from cycle + category + heir/fighter when possible. Add a synchronous `concludingRef` guard in `handleConcludeCombat`. Test: two builds → same id; applying the outcome twice → one increase. |
| RT-04 | P2 | `grep -c` over [saveSystem.test.ts](../../../src/game/saveSystem.test.ts) for `madchen`, `bloodRites`, `chancery` → `0`; [saveSystem.ts:1383-1384](../../../src/game/saveSystem.ts#L1383-L1384) sets every normalizer with `(cloned[key], cloned)` where `cloned` is the pre-normalization campaign; [saveSystem.ts:1145](../../../src/game/saveSystem.ts#L1145) `arenaTraining: (value, raw) => normalizeArenaTraining(value, raw)` and [saveSystem.ts:1297](../../../src/game/saveSystem.ts#L1297) `chanceryVeils` have no direct test. | A save round-trip is untested for the new ledgers: `dynasty.heirs` is only passed through `objectArray` (no per-heir validation), so a malformed `madchen.bloodRites` or `chanceryVeils` record is not pinned. Nothing asserts that `bloodRites.completed`, `firstBloodCycle`, `lastBoutId` or a roster-relevant `arenaTraining` key survive `normalizeCampaign`. Future normalizer changes can wipe them silently. | Add saveSystem tests: a synthetic campaign with `madchen.bloodRites`/`firstBloodCycle`/`chanceryVeils`/`arenaTraining` → `normalizeCampaign` → deep-equal; plus a hostile fixture (negative counts, unknown heir ids, oversized arrays) asserting clamped/dropped. |
| RT-05 | P2 | [madchenOperations.ts:110](../../../src/game/madchenOperations.ts#L110): `const firstBlood = heir.madchen.firstBloodCycle === undefined && options?.firstBloodEligible !== false;` — the only non-test caller besides the guarded arena branch is [demoWalkthrough.ts:1827](../../../src/game/demoWalkthrough.ts#L1827) (`recordMadchenArenaVictory(state, seededHeir.id)`, no options). | The default for an omitted option is "eligible". The arena branch is careful to compute `firstBloodEligible` from category + victim gender ([strategyEngine.ts:3860-3868](../../../src/game/strategyEngine.ts#L3860-L3868)); any other/future caller (or a demo path that changes) silently gets the +22 first-blood surge and sets `firstBloodCycle` even for an ordinary win. | Make the default opt-in (`options?.firstBloodEligible === true`) and pass it explicitly from the demo; add a unit test proving an ordinary win without the flag does not set `firstBloodCycle`. |
| RT-06 | P2 | No test in the list reaches the pure-heat lock or a save/reload mid-ladder: [chancery-veil.mjs:130-132](../../../tests/e2e/chancery-veil.mjs#L130-L132) is seeded, not walked; `grep` for `heat` in `tests/e2e/*.mjs` finds no assertion that heat falls; `bloodRites` appears only in `tests/e2e/madchen-blood-rites.mjs` and [madchenEngine.test.ts](../../../src/game/madchenEngine.test.ts). | The two P1s above both live at seams between tested parts (heat writer ↔ cycle step; graduation gate ↔ offer gate), which is exactly what the current suite does not exercise end-to-end. A green suite can coexist with a permanently locked heir and an empty Chancery offer list. | Add one focused E2E or tsx probe (no browser) for the natural ladder: enrol → drills → first blood → rites → graduate → assert the offer; and one for hit-80 → cycle advance → readable. Prefer a pure campaign fixture so the test is fast. |
| RT-07 | P2 | [arenaTraining.ts:62](../../../src/game/arenaTraining.ts#L62) `normalizeArenaTraining(value, campaign?)` gets the **raw** cloned campaign from [saveSystem.ts:1384](../../../src/game/saveSystem.ts#L1384); `trainingCandidateKeys` reads `campaign.dynasty.heirs` before any dynasty normalizer has run, while graders/arena readers call it with the normalized campaign. | Normalization is order-dependent: a roster entry rejected later by the dynasty normalizer still protects its training marker now (orphan survives), or a repaired heir id loses its marker. No test covers the mismatch between the two contexts, so the new "roster-aware" behavior can diverge between load and runtime. | Normalize the dynasty first or build the candidate key set from the normalized roster; add a saveSystem test with a junk heir and a good heir to pin which training keys survive. |
| RT-08 | P2 | [chanceryVeil.ts:340](../../../src/game/chanceryVeil.ts#L340) `stepChanceryVeils` is only called from `advanceGlobalCycle`; the offer requires `isMarkusInPower` (:108) and 50 DA. No test asserts the case where the veil was *sealed* and the player loses office before the exposure date. | If support or power disappears after sealing, the record stays pending and `chanceryVeilViews` still counts it; whether exposure should continue is untested/undocumented. This is the softest item, flagged as a question, not a proven defect. | Add an eligibility/step test for sequestration + loss of office; or explicitly document that a sealed veil still runs its clock. |

### Static repro sketches (read from source — never executed)

**RT-01, heat.** the constants say sabotage 4, bombing 10, assassination 25, a failed op 14, lock 80.

```
4 + 25 + 10 = 39        three successes, exactly the doc's number
39 + 14 + 14 + 14 = 81  three failures
81 >= 80 → madchenOperationReadiness(...).ok === false, for good
```

No branch subtracts `madchen.heat`; the only two writers both add. There is no "lie low" action to spend a cycle on.

**RT-02, veil.** `firstBloodCycle` is written once (`madchenOperations.ts:123`). `graduateMadchenIfReady` needs `completed === 4`, which needs three more qualifying wins (bloodlust 30/45/60). In any ordinary cycle plan the two numbers cannot be equal at the moment graduation lands; the offer list stays empty. A same-cycle four-rite rush is the only reachable route.

**RT-03, settlement once.** From source: `buildCombatOutcome(combat, campaign).spectatorBout?.boutId !== buildCombatOutcome(combat, campaign).spectatorBout?.boutId` — both UUIDs are fresh. `recordMadchenBloodRiteBout` compares only against `lastBoutId`, which holds the previous id.

### Why the current suite stays green

- The unit tests call `recordMadchenBloodRiteBout` with a *hand-passed* bout id and never build two outcomes from one combat; [madchenBloodRites.test.ts:78](../../../src/game/madchenBloodRites.test.ts#L78) only checks one id exists.
- The E2E [chancery-veil.mjs](../../../tests/e2e/chancery-veil.mjs) starts from a fixture where `graduated: true` and `firstBloodCycle: 5` coexist in cycle 5 (lines 130–132) — it proves the UI, not that play reaches it.
- [saveSystem.test.ts](../../../src/game/saveSystem.test.ts) never mentions the three new fields; nothing sends a campaign through `normalizeCampaign` after a blood rite.
- No test advances a cycle after heat ≥ 80. Every test that touches heat stays below 80 by construction.
- The two P1s both sit between two well-tested pieces (heat writer ↔ cycle step; graduation gate ↔ offer gate), which is where this suite has no direct assertion.

**What is already strong — keep this.**

- `spectatorBout.victim.gender` is now set at the source: `madchenFirstBloodOpponent` returns a male Unterkind with a male fallback, and [App.tsx:1407 ff](../../../src/App.tsx#L1407) puts that gender onto the bout victim. The earlier "first blood can never be earned" hole is closed at the data level; RT-02 is a separate gate.
- First blood is earned only from the `unterkind_practice` category with a male victim ([strategyEngine.ts:3860-3868](../../../src/game/strategyEngine.ts#L3860-L3868)); a `child_ludus` win cannot set `firstBloodCycle`.
- Graduation is gated by `graduateMadchenIfReady` on enrolled, not graduated, four training cycles and `madchenBloodRitesComplete` ([madchenEngine.ts:148-152](../../../src/game/madchenEngine.ts#L148-L152)); `awardMadchenGraduation` is module-private, so it cannot be called from outside.
- Rite recording refuses before first blood, counts only `slay`/`humiliate` verdicts and bounds persisted counts via `madchenBloodRiteRecord`; legacy Elite reads as completed 4. Good defensive shape.
- The humiliation shock is now enemy-only (`−2` attack, `−1` armour on the rivals' side), and `spendArenaDestabilisation` clears it once after settlement — the player roster is not debuffed.
- `stepChanceryVeils` is idempotent (exposed flag + one chronicle/deed per record) and runs inside `advanceGlobalCycle`; chancery records are capped at 12 by the normalizer.
- Hazard deaths during a race are deduped through existing eulogies (raceEngine), and `resolveRace` rejects an already-resolved race.
- `wardReadback.test.ts` covers the new `psychWardTally` readback and the asylum unit/twin-care tests are real behavioural tests, not smoke.

## Wave-2 task

### RT-W2-01 — Let Mädchen heat cool: a cycle relief with a testable lock escape

**Goal.** Make the 80-heat lock a resting beat instead of a permanent sentence: after a failed covert operation trips `MADCHEN_OPERATION_HEAT_LOCK`, a new cycle must return the heir to readiness, with the number shown and the doc telling the truth.

**Files.**
- `src/game/madchenOperations.ts` — export `decayMadchenHeat(campaign): CampaignState` (remove 8 per cycle from enrolled Mädchen, clamp 0–100; no-op when no heat).
- `src/game/strategyEngine.ts` — call it once in `advanceGlobalCycle` (beside `stepChanceryVeils`), so every cycle step has the same ordering.
- `src/game/madchenOperations.test.ts` — the cases below.
- `docs/madchen-first-blood-to-knife.md` — replace the "lie low" promise with the real rule and one worked example.

**Acceptance.**
- `./node_modules/.bin/tsx --test src/game/madchenOperations.test.ts` passes and asserts: heat 81 after a failed op + one cycle → 73 and `madchenOperationReadiness(campaign, heirId, 'sabotage').ok === true`; heat 4 → 0 (never negative); heat 100 → clamped after decay; an heir-less campaign is deep-equal unchanged.
- `./node_modules/.bin/tsx --test src/game/madchenEngine.test.ts src/game/madchenBloodRites.test.ts` still passes (the rite and graduation contracts are untouched).
- `npm run lint` exits 0.
- `grep -n "lie low" src/game/madchenOperations.ts docs/madchen-first-blood-to-knife.md` returns nothing (or quotes the new recovery mechanic).

**Out of scope.** No UI rework, no new currency, no chance-formula or bloodlust changes, no change to the Chancery eligibility gate (RT-02 — runner-up), no E2E browser addition.

**Runner-up.** RT-02: gate the Nomen Indictum on the first-blood event instead of the graduation flag — let an enrolled Mädchen in `firstBloodCycle === cycle` see the offer (or store `veilOfferCycle`), then add the natural-order unit test and an expiry assertion.

**Why this one first.** RT-01 is one pure function plus one call site, and it unblocks a player who is already stuck; RT-02 is a design decision (when should the offer exist?) and stays the runner-up.

**Test shape (proposed, not written).**

```
const locked = withHeat(campaign, 81);
const after = advanceGlobalCycle(locked);
assert.equal(madchenHeat(after.dynasty.heirs[0]), 73);
assert.equal(madchenOperationReadiness(after, heirId, 'sabotage').ok, true);
assert.equal(madchenHeat(advanceGlobalCycle(withHeat(campaign, 4)).dynasty.heirs[0]), 0);
```

**Dependencies / risks.**
- Put the decay next to `stepChanceryVeils` inside `advanceGlobalCycle`, so the ordering is stable and one test covers both.
- Reuse `MADCHEN_MAX_HEAT`; do not add a second constant for 100.
- Check `progressionGuide` snapshots and any ledger rows that count cycle steps before changing the advance path.

## Confidence

**High** for RT-01, RT-02, RT-03 and RT-04: each was read end-to-end in the current source, the inverse path was grepped for, and the cited behaviours follow directly from the referenced branches.

**Unverified:**
- No `npm test`, `npm run lint`, `npm run build` or E2E was run — no pass count is claimed from my own execution. Test counts in the repo's docs are not verified.
- RT-03's double settlement is a source reading (two `buildCombatOutcome` calls on one CombatState); I did not drive the browser to reproduce a double-click.
- RT-02's same-cycle escape hatch (four banked drills → four rites inside the first-blood cycle) is inferred from the source, not played; it may be narrower or wider.
- RT-07's normalizer ordering and RT-08's lost-office case were flagged from code shape, not exercised with fixtures.
- I did not inspect the full `arenaVerdictCamera`, `strainPhenotype`, `eugenicsEngine` or `lifeSimEngine` changes; no claims are made about them.
- No persisted/legacy save was loaded: save tests were searched by grep only.

**Confidence by finding.** RT-01 high (all heat writes grepped, constants read); RT-02 high (both gates read, graduation order read from source); RT-03 medium (mechanism certain, how often a double conclusion happens not measured); RT-04 medium (a coverage gap, not a bug); RT-05 medium (API default, no live exploit path found); RT-06 high (test grep); RT-07 low–medium (code shape); RT-08 low (open question).

**What would change this verdict.**
- A runtime trace showing `advanceGlobalCycle` or an arena win does subtract heat would clear RT-01.
- A unit test showing a natural-order graduation can still see the veil offer would clear RT-02.
- A `combat.spectatorBout.boutId` written before `buildCombatOutcome` would clear RT-03.
- A saveSystem fixture covering `madchen.bloodRites` / `chanceryVeils` would close RT-04.

Only file written is this report. No app/tests/git changes.
