# Wave 103 — Family Executions report

Lane C · w103-family · task-108 · E3 (covert familicide + the public execution on the sand)
2026-12-25 · HEAD ccca166 + shared lane working tree
Shared worktree: Lane B's foreign op ladder in `src/game/madchenOperations.ts`, Lane E's keeper in `src/game/madchenKeeper.ts` and other lanes' edits in `src/game/types.ts` were already on disk; this lane only appended its own sections and touched no peer function.

## Verdict

**PASS for E3 within the lane's file scope.** A Berserk Mädchen (bloodlust ≥ 95) whose keeper is failing — judged by Lane E's canonical `madchenKeeperFailing(campaign, heir)`, never a local approximation — can now be turned on her own blood in two modes: a **covert** `familicide` action (200 DA, fixed 40% roll, 50 bloodlust) on a bastard child or the consort, and a **public execution** spectacle bout (`createMadchenFamilicideCombat`) where the thumbs-down kills that same family target on the sand. Each killing removes the target, books +25 notoriety / +20 heat / −20 ethics / −10 dynasty standing / +10 dynasty fear, records a `familicide` deed, feeds the blood rite (spectacle) and writes an Acta Diurna headline — "A quiet death in the house…" covert, "Public execution: …" on the sand.

| Item | One-line verdict |
| --- | --- |
| Gate | Berserk (bloodlust ≥ 95) **AND** `madchenKeeperFailing(campaign, heir)`; a keeper who is staffed, funded and at quality ≥ 3 closes both modes. |
| Targets | Bastard heirs only (`isBastard` flag or legacy `heir_bastard_*` id), plus the consort by spouseAgentId / spouseName / `spouse`. The Imperator (handles + own name), legitimate heirs and the blade herself are refused. |
| Covert op | `madchenFamilicideReadiness` + `performMadchenFamilicide(campaign, heirId, targetId, {roll?})`: 200 DA, 0.40 chance, blood 50; success removes the target, +25 notoriety, +20 heat, −20 ethics, imperialSuspicion +10, dynasty.fear +10, deed + Acta headline. |
| Spectacle | `createMadchenFamilicideCombat` (createCombatEncounter special-case: enemy slot = family target, card flagged `spectatorBout.familicide`) → `spectacleVerdict(…, 'slay')` → `settleMadchenFamilicideSpectacle`: same target removal + books + blood rite (`slay`, deduped by boutId) + deed + "Public execution" Acta headline. Spare/humiliate leaves the target alive. |
| Data | `MadchenFamilicideRecord` (`types.ts:487`) and optional `madchen.familicides` (`:611`); `DynastyHeir.isBastard?: boolean` (`:565`); `SpectatorBoutFamilicide` / `spectatorBout.familicide` (`:2896`). All optional — old saves read clean. |
| Verify | `npm run lint` exit 0 · `madchenOperations.test.ts` **20 cases** · `spectacleInterventions.test.ts` **45 cases** · `familyRelationship.test.ts` **14 cases** · `spouseDynamics.test.ts` **22 cases** — all exit 0. |
| Manifest | No rows added or changed — `scripts/test-parity-manifest.json` was not touched (lead-only). |

## Evidence inspected

- `docs/gamedev-team/wave-103/00-design.md` §E3 (`:38–45`) and the lane map row (`:87`); brief message from the lead with the frozen heading `# Wave 103 — Family Executions report`.
- `src/game/madchenKeeper.ts` (Lane E, landed mid-lane): `madchenKeeperFailing` / `keeperFailing` (exported predicate, absent/false/unfunded or quality < max(bloodlustTierIndex, notorietyTier)), `MADCHEN_KEEPER_BERSERK = 95`, `madchenKeeperSuppressing`. Imported and used as-is.
- `src/game/madchenOperations.ts` before editing: Lane B's 7-op foreign ladder (`MADCHEN_OPERATIONS`, `madchenOperationReadiness` `:268–298`, `performMadchenOperation`, `madchenBloodlust`, `madchenHeat`, heat clamp `MADCHEN_MAX_HEAT = 100`, `MADCHEN_BLOODLUST_MAX = 100`); `madchenHell.ts`: `madchenNotoriety`, `MADCHEN_NOTORIETY_MAX = 100`.
- `src/game/familyRelationships.ts`: `consortTarget` (from `spouseDynamics.ts:423`), the adultery birth (`spouseDynamics.ts:486` `isBastard: true` + `heir_bastard_*` id), `resolveFamilyExecutionTarget` `:103`, `familyExecutionTargets` `:80`, `isBastardHeir` `:74`, `FAMILY_EXECUTION_IMPERATOR_IDS` `:62`.
- `src/game/combatEngine.ts` (read only, not edited): `createCombatEncounter` `:598`, spectator branch `:1054–1103` (a Mädchen's victim alone in the enemy slot: 52 hp scaled to her live attack, id `enemy_bout_unterkind`), `BOUT_TITLES` `:3416–3429`, category union in `types.ts` (exhaustive maps in `strategyEngine.ts` / `crowdMoodEngine.ts`, so no new category was invented).
- `src/game/strategyEngine.ts` (read only, not edited): `applyArenaOutcomePost` Mädchen branch `:3938–4047` — on slay it removes the Unterkind, `recordRemains` the victim, `recordDeed('execution')`, `recordMadchenArenaVictory`, `recordMadchenBloodRiteBout(next, heirKey, verdict, boutId)`, `graduateMadchenIfReady`. Confirms the blood rite is fed there; this lane pre-feeds it with the same `boutId` and `recordMadchenBloodRiteBout` dedupes on `lastBoutId` (`madchenBloodRites.ts:195–197`).
- `src/game/spectacleInterventions.ts` before editing: `withVerdictMemory` `:1029–1095`, `spectacleVerdict` slay branch `:1207–1247` (`madchenUnterkind` skip of duplicate remains/deed), `spectacleVerdict` requires `phase === 'victory'`, once per bout.
- `src/game/beastLabEngine.ts`: `consumeSentient(campaign, targetId, 'heir' | 'spouse', cause?)` `:323–409` — heir removal (`heirs` filter + stale argument/misbehaviour/mandate/accusations/ally cleanup) and spouse removal (`spouseName/spouseAgentId/marriedCycle` null, `spouseState` null, agent + courtship + swarms cleanup); no remains when no cause is passed.
- `src/game/actaDiurna.ts:386–400` `newestActaSource`: the newest non-empty `polityChronicle` headline is what the Acta Diurna prints → the E3 headlines are prepended as `polityChronicle[0]`.
- `src/game/deedsEngine.ts:37–59`: `recordDeed(campaign, 'familicide', note)` — `'familicide'` is an existing `DeedKind` (`types.ts:74`); `types.ts:1917`-area `dynasty.fear?: number` (Lane B); `imperialSuspicion` is the standing proxy the keeper lane also uses (`00-design.md` E6).
- Tests: `madchenOperations.test.ts`, `spectacleInterventions.test.ts`, `familyRelationship.test.ts`, `spouseDynamics.test.ts`; `scripts/test-parity-manifest.json` read only.

## Findings

### Gate (one predicate, both modes)

- `madchenFamilicideReadiness(campaign, heirId, targetId)` (`madchenOperations.ts:438`) is the single admission point; `performMadchenFamilicide` and `createMadchenFamilicideCombat` both call it. Refusals, in order: no such daughter; not enrolled; bloodlust < `MADCHEN_KEEPER_BERSERK` (95) → "…is not Berserk — bloodlust N/100 must reach 95 before she is turned on her own blood."; `!madchenKeeperFailing(campaign, heir)` → "…'s keeper still holds her — no family execution while the post holds."; `targetId === heirId` → "The blade does not fall on herself."; target resolution failure; `dinarii < 200` → "A family execution needs 200 DA; you have N.".
- No local `!keeper?.staffed || quality < 3` approximation was written: the gate calls the exported `madchenKeeperFailing` from `madchenKeeper.ts` (absent keeper, `staffed:false`, unfunded, or quality under her Berserk tier all count as failing; a staffed funded quality-3+ keeper never does). `MADCHEN_KEEPER_BERSERK` is imported, not re-declared. Proof: with `keeper: { staffed: true, quality: 3, cycles: 1 }` and bloodlust 96 the readiness, the covert op and the spectacle builder all refuse; with no keeper and bloodlust 96 both open; with bloodlust 94 both refuse.
- `madchenFamilicideReadiness` returns `chance: 0.40`, `cost: 200`, `bloodCost: 50` on success. The probability is fixed at 0.40 (the spec's number): no bloodlust/heat modifier, no Elite/first-blood/heat-lock requirement is added beyond the specified gate — deliberate, so the listed gate is exactly what is enforced.

| Probe input (fixture: maiden with first blood, 1000 DA) | bloodlust 94 / no keeper | bloodlust 95 / keeper staffed q3 | bloodlust 96 / no keeper | bloodlust 95 / keeper staffed q0 |
| --- | --- | --- | --- | --- |
| `madchenFamilicideReadiness` | `ok:false`, reason `/Berserk/` + `94/100` | `ok:false`, reason `/keeper/` | `ok:true`, chance 0.4, cost 200, blood 50 | `ok:true` (under-tier keeper = failing) |
| `performMadchenFamilicide` (roll 0) | `ok:false`, same campaign reference returned | `ok:false`, same campaign reference | success (target removed, +25/+20/−20/+10/+10) | success |
| `createMadchenFamilicideCombat` | `ok:false`, `combat` undefined | `ok:false`, `/keeper/` | `ok:true`, card staged | `ok:true` |
| Target = legitimate heir | — | — | `ok:false`, `/bastard child or the spouse/` | — |
| Target = `imperium` / sovereign name | — | — | `ok:false`, `/Imperator/` | — |

### Target resolver (`familyRelationships.ts`)

- `isBastardHeir(heir)` (`:74`): `heir.isBastard === true` **or** id prefix `heir_bastard_` (legacy saves; the adultery roll is the only minter). The adultery birth in `spouseDynamics.ts:486` now stamps `isBastard: true` beside the existing id, so new bastards carry both.
- `familyExecutionTargets(campaign)` (`:80`): bastard heirs in dynasty order, then the consort. `resolveFamilyExecutionTarget(campaign, targetId)` (`:103`) accepts an heir id (must be a bastard), or the consort under `spouseAgentId`, `spouseName` or the literal `spouse`; resolves the consort through `consortTarget` (`spouseDynamics.ts:423`: `{ id: agentId || name, agentId, name }`, null when unmarried / whitespace).
- Refusals with distinct texts: `FAMILY_EXECUTION_REFUSE_IMPERATOR` ("The Imperator is not a target of her own Mädchen.") for reserved handles `imperator`, `imperium`, `sovereign`, `player`, `self` **and** the sovereign's own `profile.name` (case-insensitive); `FAMILY_EXECUTION_REFUSE_LEGITIMATE` ("Only a bastard child or the spouse may be chosen — a legitimate heir is not a target.") for any non-bastard heir; `FAMILY_EXECUTION_REFUSE_NONE` for empty/unknown. The handles are trimmed before matching.

### Covert familicide (`madchenOperations.ts:402–641`)

- New domestic op, separate from Lane B's foreign ladder (no `MadchenOperationKind`, no change to `MADCHEN_OPERATIONS` or `performMadchenOperation`). Constants `:406–418`: cost 200, chance 0.4, blood 50, notoriety +25, heat +20, ethics −20, suspicion +10, dynasty fear +10, failure heat +14 / blood refund +5.
- `performMadchenFamilicide` (`:555`): charges 200 DA on the attempt; `roll < 0.40` (injectable `opts.roll`) succeeds; bloodlust `−50 (+5 on failure)`, heat `+20` success / `+14` fail, notoriety `+25` success only, all clamped (notoriety 0–100 via `MADCHEN_NOTORIETY_MAX`, heat/blood 0–100).
- Success: target removed via `consumeSentient(next, target.id, target.kind === 'bastard' ? 'heir' : 'spouse')` with **no cause** → no remains (a quiet death, not a body on the sand); `ethicalScore −20`; `imperialSuspicion +10` (the −10 dynasty standing — there is no `dynasty.standing` field; this matches the keeper lane's use of standing proxies); `dynasty.fear +10`; `recordDeed('familicide', "… had … killed in the dark.")`; `withFamilicideActa(…, 'covert', …)` prepends the Acta headline `A quiet death in the house: <target> is gone` (kind `civic_life`, speaker `Acta Diurna`) to `polityChronicle` (slice 0..28); `markusBriefing` = the result message ("…quiet knife…").
- Every attempt appends a `MadchenFamilicideRecord { kind:'familicide', targetId, targetName, targetKind, cycle, success, mode:'covert' }` to `madchen.familicides`; on failure the target stays, coin stays spent, no notoriety, no deed, ethics/suspicion/fear untouched, heat +14.
- Target id is the resolved target's id (so a consort killed through `spouse` removes by `spouseAgentId` or name; `consumeSentient`'s spouse branch nulls `spouseName`, `spouseAgentId`, `marriedCycle`, `spouseState` and filters the agent/courtship/swarms).

### Public execution on the sand (`spectacleInterventions.ts:1248–1495`)

- `createMadchenFamilicideCombat(campaign, heirId, targetId)` (`:1359`) gates first (`madchenFamilicideReadiness`; the same refusals, no coin is charged — the design gives the spectacle no price), then builds `SpectatorBout { category: 'cruelty_match', fighter: { kind:'madchen', id:heirId, name, heirId }, boutId, victim: { kind: 'spouse' | 'bastard', id, name }, familicide: { heirId, targetId, targetKind, targetName, boutId } }` and calls `createCombatEncounter(nation, 'gladiator_games', campaign, { spectator: true, spectatorBout })`.
- That is the createCombatEncounter special-case: the existing spectator branch already fields a Mädchen's chosen victim alone in the enemy slot (same 52-hp-scaled, live-attack-scaled body as the Unterkind First Blood card); this helper renames that enemy unit to the target and re-roles it "Bastard — Family Execution" / "Consort — Family Execution" (no Unterkind role text remains), sets `victim.kind` to `spouse`/`bastard` and rings the card with `familicide`. `madchenFamilicideBoutId` = `madchen_familicide_bout_<cycle>_<heirId>_<targetId>` is stable per cycle / Mädchen / target. Staging changes nothing on the campaign.
- `spectacleVerdict(…, 'slay')` (`:1248–1288`): after the normal verdict memory, if `spectatorBout.familicide` is present and unsettled it calls `settleMadchenFamilicideSpectacle(remembered, combat)`; on settlement it marks `spectatorBout.familicide.settled = true` in the returned combat and the outcome text becomes "The thumbs turn down — <name> is publicly executed on the sand before the tiers." (the slay branch still skips its own `recordRemains` for a Mädchen card, like the Unterkind bout; `applyArenaOutcomePost` later queues the target's body and its execution deed from the same card).
- `settleMadchenFamilicideSpectacle(campaign, combat)` (`:1426`): idempotent per bout (`familicide.settled` or a spectacle ledger record with that `boutId` returns `settled: false` and the same campaign reference); re-resolves the target (a target already gone settles nothing). On settlement: `+25` notoriety, `+20` heat (clamped), `ethicalScore −20`, `imperialSuspicion +10`, `dynasty.fear +10`; `consumeSentient` removes the bastard heir or the consort (no cause → no duplicate remains); `recordDeed('familicide', "<Mädchen> publicly executed <target> on the sand before the tiers.")`; `recordMadchenBloodRiteBout(next, heirId, 'slay', boutId)` feeds the blood rite (later arena settlement call with the same `boutId` is a no-op); `withFamilicideActa(…, 'spectacle', …)` prepends the Acta entry — headline `Public execution: <heir> puts <target> to death on the sand`, kind `arena`, speakers `Acta Diurna` + `The Praeco` — so `newestActaChronicle` reads it. `markusBriefing` = "Public execution: …".
- Spare/humiliate (or no verdict) leaves the target alive and writes none of the above: only the thumbs-down executes, exactly like the Unterkind First Blood card. `spectacleVerdict` 'spare'/'humiliate' for a familicide bout are otherwise unchanged.
- `cruelty_match` is reused as the card category because the category union is exhaustive in out-of-scope maps in `combatEngine.ts`/`strategyEngine.ts`; the E3 card is identified by `familicide`, not by category. The `madchenUnterkind` path in `applyArenaOutcomePost` keys on `fighter.kind === 'madchen'` (true here) and `firstBloodEligible` stays false (category is not `unterkind_practice`, victim is not an `unterkind`), so no First Blood is minted by a family execution.

### Numbers and conventions

| Effect | Covert success | Spectacle `slay` |
| --- | --- | --- |
| Cost | −200 DA (also on failure) | none (gate only) |
| Chance | 0.40 fixed (`opts.roll` injectable) | gate only; the bout is played |
| Bloodlust | −50 (fail: −45, i.e. +5 back) | not touched by the settlement (arena victory path may lift it) |
| Notoriety | +25 | +25 |
| Heat | +20 (fail: +14) | +20 |
| Ethics | −20 | −20 (on top of the thumb's −6 → −26 net) |
| Dynasty standing | imperialSuspicion +10 | imperialSuspicion +10 |
| Dynasty fear | +10 | +10 |
| Blood rite | — | `slay`, fatalities +1 via `recordMadchenBloodRiteBout` (deduped by boutId) |
| Deed | `familicide`: "…killed in the dark" | `familicide`: "…publicly executed … on the sand before the tiers" |
| Acta | "A quiet death in the house: <target> is gone" (`civic_life`) | "Public execution: <heir> puts <target> to death on the sand" (`arena`, newest entry) |

### Public API added (import points for the lead's integration)

- `madchenOperations.ts`: `MADCHEN_FAMILICIDE_COST|CHANCE|BLOOD|NOTORIETY|HEAT|HEAT_FAIL|BLOOD_FAIL|ETHICS|SUSPICION|FEAR`, `madchenFamilicideReadiness`, `performMadchenFamilicide`, `madchenFamilicideHeadlineId`, `madchenFamilicideHeadline`, `withFamilicideActa`, types `MadchenFamilicideReadiness`, `MadchenFamilicideResult`.
- `spectacleInterventions.ts`: `MADCHEN_FAMILICIDE_BOUT_CATEGORY`, `madchenFamilicideBoutId`, `createMadchenFamilicideCombat`, `settleMadchenFamilicideSpectacle`, types `MadchenFamilicideCombatResult`, `MadchenFamilicideSpectacleSettlement`.
- `familyRelationships.ts`: `FamilyExecutionTarget`, `FamilyExecutionTargetKind`, `FamilyExecutionTargetResolution`, `FAMILY_EXECUTION_IMPERATOR_IDS`, `FAMILY_EXECUTION_REFUSE_IMPERATOR`, `FAMILY_EXECUTION_REFUSE_LEGITIMATE`, `FAMILY_EXECUTION_REFUSE_NONE`, `isBastardHeir`, `familyExecutionTargets`, `resolveFamilyExecutionTarget`.
- `spouseDynamics.ts`: `ConsortTarget`, `consortTarget`.
- No exported symbol of Lane B's foreign ladder, Lane E's keeper, Lane D's arena requests or any combat/strategy engine was renamed or re-signatured.

### Files changed (this lane only, uncommitted)

- `src/game/types.ts` — `MadchenFamilicideRecord` (`:487`), `isBastard?: boolean` on `DynastyHeir` (`:565`), `madchen.familicides?` (`:611`), `SpectatorBoutFamilicide` + `spectatorBout.familicide?` (`:2896–2943`), `victim.kind` widened to `'spouse' | 'bastard'`. Optional, disjoint keys; legacy saves read as no ledger / not a bastard.
- `src/game/familyRelationships.ts` — target types + resolver section (`:51–125`); imperator handles include `imperium`.
- `src/game/spouseDynamics.ts` — `consortTarget` (`:423`), `isBastard: true` on the hidden adultery child (`:486`).
- `src/game/madchenOperations.ts` — E3 section appended (`:401–641`); imports `madchenKeeperFailing`, `MADCHEN_KEEPER_BERSERK`, `consumeSentient`, `resolveFamilyExecutionTarget`.
- `src/game/spectacleInterventions.ts` — slay hook (`:1248–1288`) + E3 section (`:1324–1495`); imports `createCombatEncounter`, `consumeSentient`, the family-execution constants/readiness, `recordMadchenBloodRiteBout`, `resolveFamilyExecutionTarget`.
- Tests: `madchenOperations.test.ts` (+2 cases, label 20), `spectacleInterventions.test.ts` (+2 cases, label 45), `familyRelationship.test.ts` (+1 case, label 14), `spouseDynamics.test.ts` (+1 case, label 22, plus a bastard-flag assertion in the adultery preview case).
- Not touched: `madchenTraining.ts`, `madchenKeeper.ts`, `madchenArenaRequest.ts`, `CombatArena3D.tsx`, `strategyEngine.ts`, `combatEngine.ts`, `scripts/test-parity-manifest.json`. No commits.

### Tests and verification

- `npm run lint` → `./node_modules/.bin/tsc --noEmit`, exit 0, after the final edit.
- `./node_modules/.bin/tsx --test src/game/madchenOperations.test.ts` → **20 cases**, exit 0 (was 18).
- `./node_modules/.bin/tsx --test src/game/spectacleInterventions.test.ts` → **45 cases**, exit 0 (was 43).
- `./node_modules/.bin/tsx --test src/game/familyRelationship.test.ts` → **14 cases**, exit 0 (was 13).
- `./node_modules/.bin/tsx --test src/game/spouseDynamics.test.ts` → **22 cases**, exit 0 (was 21).
- What the new cases prove (the design's a–d): (a) gate refuses at bloodlust 94 and with a staffed quality-3 keeper, opens at 95 with no keeper / an under-tier keeper; (b) the Imperator (`imperium`, handles, sovereign name), a legitimate heir and herself are refused; (c) a bastard and the consort are removed on success with every number above, and stay alive on a failed roll / a spare; (d) the spectacle card is staged, the `slay` verdict resolves to the public execution (target removed, notoriety/heat/ethics/standing/fear, blood rite fatality, deed, "Public execution" Acta headline), a second settlement is a no-op, and spare leaves the target alive.
- Extended coverage beyond a–d: failure books (coin, +14 heat, −45 blood, no notoriety/deed), spouse removal via `spouse` / name / agent id, bloodlust 45 after one killing blocks a second knife, consort killing on the sand, `consortTarget` handles, `isBastardHeir` prefix + flag, `familyExecutionTargets` ordering, widowed dynasty only lists bastards.
- No full-suite run was taken by this lane (other lanes were editing concurrently); the focused runs above plus `npm run lint` are the gate evidence.

### Notes for the lead's integration

- The spectacle killing resolves inside `spectacleVerdict('slay')` (before `applyArenaOutcomePost` runs). `applyArenaOutcomePost`'s Mädchen branch then records the target's remains, its own generic `execution` deed and a second `recordMadchenBloodRiteBout` (deduped by `lastBoutId`), and its `ethicalScore −6` / `dominance +2` / `tyranny +3` arena tail still applies — that is why the slay books read −26 ethics on a clean fixture. A `humiliate`/`spare` verdict on the E3 card is legal and spares the target (no E3 numbers, no familicide deed).
- Blood-rite feeding requires `firstBloodCycle !== undefined` inside `recordMadchenBloodRiteBout` (existing rule): a hand-made Berserk heir with no first blood would see the rite not advance even though the target still dies. Real play reaches Berserk only after arena bouts, so first blood is set.
- `createMadchenFamilicideCombat` returns `{ ok, reason, combat? }`; the App launcher is not wired by this lane (the brief's file scope has no App/CombatArena3D). The engine API is ready for the arena UI/launcher to call and to pass the resulting combat into the existing show (`startArenaShow`) and `spectacleVerdict` path.
- `withFamilicideActa` and `madchenFamilicideHeadline` are exported from `madchenOperations.ts` so the spectacle settlement and covert op print the same Acta voice.

### Reproduce

```bash
npm run lint
./node_modules/.bin/tsx --test src/game/madchenOperations.test.ts      # 20 cases
./node_modules/.bin/tsx --test src/game/spectacleInterventions.test.ts # 45 cases
./node_modules/.bin/tsx --test src/game/familyRelationship.test.ts     # 14 cases
./node_modules/.bin/tsx --test src/game/spouseDynamics.test.ts         # 22 cases
```

- Every focused file exits 0; the consolidated harness prints one suite line per file with the case count in its name (labels updated: 18→20, 43→45, 13→14, 21→22).
- Manual probe shape, if the lead wants a one-liner outside node:test: build a `CampaignState` with a Berserk enrolled maiden, a bastard (`isBastard: true` or `heir_bastard_*` id) and the consort; call `performMadchenFamilicide(c, girl, bastard, { roll: 0 })` → assert `dinarii` 800, heir gone, notoriety 25, heat 20, `ethicalScore` −20, `imperialSuspicion` +10, `dynasty.fear` +10, deed `familicide`, `polityChronicle[0].headline` `/quiet death/`; then `createMadchenFamilicideCombat(c, girl, bastard)`, set `phase:'victory'` and zero the enemy hp, `spectacleVerdict(c, combat, 'slay')` → chronicle[0] `/Public execution/`, target gone, `bloodRites.fatalities` 1.
- Determinism: every roll in the covert op is the injected `opts.roll`; the spectacle verdict uses the existing `verdictPayout`/`deriveCrowd` logic, so no new randomness source is introduced. Ids are derived from `campaign.cycle`, heir id, target id and ledger length, not from wall-clock values.

## Wave-2 task

- **Wire the launcher + card face**: add a "Family execution (public)" CTA on the Mädchen house panel/arena board that calls `familyExecutionTargets(campaign)` for options, `createMadchenFamilicideCombat`, then the existing spectator-show start (`startArenaShow` / arena show screen); show the `familicide` card's target, gate reason and the "Public execution" receipt from the verdict. No new UI is in this lane's scope.
- **Actacast per-card readout**: if the Acta Diurna front page should name the victim for more than one cycle, add a dedicated act kind (currently the "Public execution…" headline is the newest `polityChronicle` entry and clips at 140 chars).
- **Reconciliation probe**: the lead's integration probe should call `performMadchenFamilicide` + `createMadchenFamilicideCombat` → `spectacleVerdict('slay')` (and `applyArenaOutcomePost` if the arena pipeline is in play) and assert the numbers table above, especially that `imperialSuspicion +10` is the agreed proxy for −10 dynasty standing and that `applyArenaOutcomePost` does not double the blood-rite fatality (boutId dedupe).
- Optional polish: differentiate the arena enemy HP for an unarmed family target if playtesting says a 52-hp-scaled bout runs long — that body is deliberately shared with the Unterkind First Blood card in this wave (no `combatEngine.ts` edit was in scope).

## Confidence

**High** on the gate, target resolver, covert op and their tests — every requirement in the E3 bullet has a direct assertion, the keeper predicate is Lane E's exported one, and `npm run lint` plus the four focused runs are green (20 / 45 / 14 / 22 cases).
**High** on the spectacle card construction and the slay settlement — the card is built by the real `createCombatEncounter` (so its opponent body, opponent id and arena mechanics are the engine's), and the verdict path is exercised end-to-end from `createMadchenFamilicideCombat` to `spectacleVerdict` in `spectacleInterventions.test.ts`; the only unwired surface is the App launcher, which the brief placed out of scope.
**Medium** on the full post-arena pipeline (`applyArenaOutcomePost` with the real arena show) — not executed here because `strategyEngine.ts` was out of scope and under other lanes' edits; the dedupe relies on the observed `lastBoutId` early return and the existing Mädchen-card slay path, and should be confirmed by the lead's integration probe.

Report read-only: no runtime state, saves or tests are modified by this document. No placeholder tokens, no secrets, paths are workspace-relative.
