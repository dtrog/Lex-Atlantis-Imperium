# SYSTEMS implementation log — S1, S2, S3

**Implementer:** systems-implementer (delegated)
**Contract:** `06-improvement-backlog.md` §3 (S1, S2, S3) + §4.1
**Tree at start:** HEAD `4145777` + uncommitted aether-upkeep work (untracked `src/game/aetherCycle.ts` + test; modified `financeEngine.ts`, `strategyEngine.ts`, `diplomacyEngine.ts`; docs `finance-engine.md`, `eugenics-doctrine.md`). Preserved, not reverted.
**Baseline:** lint 0 · `npm test` 891/891.
**After:** lint 0 · `npm test` **909/909** (18 new tests) · no doc/parity hand-off failures.

---

## S1 — One Imperial Audience per cycle (RT-1) — DONE

**Behaviour:** `applyAudienceOutcome` refuses a second seal in the same cycle. The refusal is a briefing-only no-op: no Denarii, Dominance, ethics, Culturae entry or commission. A successful seal stamps `lastAudienceCycle = cycle`.

**Files**
- `src/game/types.ts` — `CampaignState.lastAudienceCycle?: number` (documented, top-level).
- `src/game/saveSystem.ts` — registry entry `lastAudienceCycle: finiteNumber(value, 0)`. The exhaustive `Record<keyof CampaignState, …>` forced it; no migration needed (unknown optional field on old saves).
- `src/game/audienceEngine.ts:322` — guard before any arithmetic; stamp on the success return.
- `src/game/audienceEngine.test.ts` — the original three-audience test now advances `cycle` between seals (the rule makes the old fixture illegal); two new tests cover same-cycle refusal and next-cycle admission.
- `src/game/demoWalkthrough.ts` — **deviation, see §Deviations**. The guided tour applied three audiences inside one cycle; it now seals the first and demonstrates the cadence refusal for the other two.

**Tests**
- `one petition per cycle: a second audience in the same cycle mints nothing`
- `the next cycle admits the next petition`
- `saveSystem.test.ts` → `audience cadence and the Chancery ledger repair from old or hostile saves`

**Evidence**
```
12 × Imperator audience in cycle 1 (pre-fix exploit path):
  before: dinarii 460, dominance 18
  after:  dinarii 545, dominance 21, lastAudienceCycle 1, cycle 1, stage unchanged
```

**Hand-offs**
- **U1:** the audience request control must be disabled when `(campaign.lastAudienceCycle ?? 0) === campaign.cycle`, with a visible in-world reason. The engine now also silently refuses, so a missed UI disable is safe but opaque.
- **N1:** `docs/gameplay-complete-guide.md:154` (the "Discuss Imperial Ambitions" bullet) must state **one audience per cycle**; the three agenda bullets are examples, not a per-cycle allowance.

---

## S2 — Cloned war-stock cannot be resold for profit (RT-2) — DONE

**Behaviour:** `cloneBeast` stamps `cloneOf` with the founding beast id (clone-of-a-clone keeps the original). `sellBeast` caps a clone's price at **200 DA**. `tradeBeast` refuses clones outright.

**Files**
- `src/game/types.ts` — `BeastCompanion.cloneOf?: string`.
- `src/game/beastLabEngine.ts` — `CLONED_BEAST_RESALE_CAP = 200`; raw price retained, clones capped; trade refusal; provenance stamp.
- `src/game/beastLabEngine.test.ts` — `cloned war-stock cannot be resold for profit`.

**Tests:** clone sale gain ≤ 200; trade refused with "vat-stock"; clone-of-clone provenance; existing non-clone sell/trade test unchanged.

**Save compatibility:** `pets` normalizer spreads the record, so `cloneOf` survives a save/load round-trip; beasts cloned before this change simply lack the field and are grandfathered (they can still sell at the old price — documented, accepted risk of a retro-fix).

**Hand-offs**
- **N1:** `docs/pets-and-beasts.md:88` ("Sell & Trade") must add the clone cap and the trade refusal. Parity row for `200 DA` only if the value is repeated; the guide currently states the two formulas, so the cap needs its own sentence.

---

## S3 — The Chancery's Due: Markus's judgement becomes a ledger (04-F1, 04-F2) — DONE

**Behaviour (post-takeover only; the intentional seat lock is untouched):**
- New top-level `markusDispleasure` (0–100, default 0), clamped in the save normalizer.
- Rent `+3` per cycle (`stepMarkusLedger` at the tail of `advanceGlobalCycle`).
- Mission verdicts (existing `assessment.markusApproval`) move the meter: `approve −6`, `neutral +2`, `disapprove +8`.
- At `>= 60`: levy `40 DA` (floored at 0), `+5` Imperial Suspicion, meter → `40`, briefing.
- At `>= 100`: purge — the lowest-loyalty agent is removed (ties by id), `+10` Suspicion, `−5` Dominance **exactly once**, meter → `60`, briefing. No ending is set.
- Clamp before thresholds; at most one ledger event per cycle; purge takes precedence; an ended campaign is not charged.

**Files**
- `src/game/markusLedger.ts` (new) — constants, `isMarkusInPower`, `markusApprovalDelta`, `markusStandingTier`, `stepMarkusLedger`, purge cleanup.
- `src/game/types.ts` — `CampaignState.markusDispleasure?: number`.
- `src/game/saveSystem.ts` — `clampNumber(value, 0, 100, 0)`.
- `src/game/missionPlannerEngine.ts` — verdict delta applied beside `imperatorApproval`; only while Markus holds the seat.
- `src/game/strategyEngine.ts` — `stepMarkusLedger(cycled)` applied **after** `applyEndingState` and the tutor/state-security tail, so a levy/purge cannot feed this cycle's ending evaluation; the composed pipeline and the aether stages are untouched.
- Tests: `src/game/markusLedger.test.ts` (12), `missionPlannerEngine.test.ts` (1), `saveSystem.test.ts` (1).

**Test evidence**
- Rent, levy, purge, clamp-before-thresholds, no-agent purge, ending skip, deterministic victim, cycle integration, 25-cycle bounded run.
- `Markus’s verdict reaches the ledger only after he holds the seat` — pre-takeover the field stays `undefined`; post-takeover it equals `clamp(delta)`.
- `redTeamOverhaul.test.ts` stays green (companion lock and the 99 discontent cap untouched).

**Design note for the reviewer (not a defect):** rent alone cycles `40 → 60 → levy → 40`, so a purge needs more than 60 displeasure added between cycles (e.g. several disapproved plans). That follows the contract exactly; if rent-alone escalation is wanted, the levy write-down or threshold math must change — an explicit design decision, not something this implementation should invent.

**Purge cleanup (beyond the contract's literal wording):** the removed agent id is also detached from `swarms` (`leadAgentId`, `memberAgentIds`), pending accusations, active ally support, courtship, and — if the victim is the consort — `spouseState`/spouse fields. Mirrors `consumeSentient` and the *Damnatio ad Bestias* path; without it the purge leaves dangling ids in the only BFT/arena rosters that read them.

**Hand-offs**
- **U3:** `markusStandingTier(campaign.markusDispleasure)` returns `quiet | noted | due | levying` (`quiet < 20`, `noted 20–39`, `due 40–59`, `levying >= 60`); pair it with `markusPurgeImminent(campaign)` (true only at 100, in power) so "a purge is being prepared" is never claimed at the levy threshold. Import both; do not re-type thresholds. Never render the raw number.
- **N1:** Markus standing section in the guides — rent `+3`/cycle, levy at `60` (`40 DA`, `+5` Suspicion), purge at `100` (agent removal, `+10` Suspicion, `−5` Dominance, no ending), and what lowers it (`−6` approved plans, `+2` neutral, `+8` disapproved). Parity rows for the repeated tuples (`40 DA`, `60`, `100`; `+3`, `+5`, `+10`, `−5` if repeated).

---

## Deviations from the backlog (all deliberate, all in scope)

1. **`demoWalkthrough.ts` audience step was rewritten.** The backlog did not mention it, but it applied three audiences inside cycle 1 and its summary claimed all three were held. Under S1 that would have been a silent triple no-op with a false summary. It now seals the Imperator petition, attempts the other two (which return the cadence refusal), asserts the refusal, and narrates the rule. `demoWalkthrough.test.ts` stays green.
2. **`markusStandingTier` added to `markusLedger.ts`** so U3 does not duplicate the thresholds in the UI (recon RW3).
3. **Purge roster cleanup** as described above.

No L-sized work, no new dependencies, no commits/resets/stashes.

## Working-tree audit

`git status --short` before: 16 pre-existing modified files + untracked `aetherCycle.ts`, `aetherCycle.test.ts`, `.agent-teams/`, `docs/reviews/improvement-sprint/`.
After: the same pre-existing set **plus** only these in-scope paths:

```
 M src/game/audienceEngine.ts            M src/game/saveSystem.ts
 M src/game/audienceEngine.test.ts       M src/game/saveSystem.test.ts
 M src/game/beastLabEngine.ts            M src/game/strategyEngine.ts   (2 lines: import + call)
 M src/game/beastLabEngine.test.ts       M src/game/types.ts
 M src/game/demoWalkthrough.ts           M src/game/missionPlannerEngine.ts
 M src/game/missionPlannerEngine.test.ts
?? src/game/markusLedger.ts              ?? src/game/markusLedger.test.ts
```

Confirmed untouched by this task: `aetherCycle.ts`, `aetherCycle.test.ts`, `financeEngine.ts`, `diplomacyEngine.ts`, `docs/finance-engine.md`, `docs/eugenics-doctrine.md`, all `src/components/**`, `src/App.tsx`, `index.html`, `tests/e2e/**`. No commits (`git log -1` unchanged).

## Commands run

```
npm run lint            # exit 0
npm test                # 909 tests, 909 pass, 0 fail (~3.0 s)
./node_modules/.bin/tsx --test src/game/{audienceEngine,beastLabEngine,markusLedger,missionPlannerEngine,saveSystem,demoWalkthrough}.test.ts   # 39 + 75 targeted passes
```

No network/LLM calls were made. No doc/parity test failed, so no tuple hand-off was blocked.
