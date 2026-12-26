# Wave 201 — Redteam + Testing Review

## Verdict

**Conditional pass.** The Wave 200 Imperator layer — the cull, the personal vetting/replenishment decree, the
world population counts, and the Jungen victim-kind resolver — is pure TypeScript, deterministic, seat-gated and
fully green on the live tree. I ran the real gates myself and every one passed: `npm test` → **316 pass / 0 fail**,
`npm run lint` → exit 0, `npm run --silent test:parity` → **PARITY OK** (`files=316 raw=29904/29904 problems=0`),
and `tsx --test tests/e2e/fleet-manifest.test.mjs` → **3/3**.

But I found two P1 breaks that only appear once the player reaches the Imperator seat. First, `stepImperatorCull`
fires the whole cull **every cycle** whenever `currentOfficeId === 'imperator'`, with no Mädchen precondition —
yet the requirement (m12688) frames the cull as what happens *if the Mädchen manages to slaughter all of them*.
Second, `vetImperatorCandidate` has no population cap, so the two compose into a 1,350 DA/cycle cull→replenish
treadmill that deletes the same citizenry the Economist seat's household upkeep and the War Table depend on.
There is no P0 (no crash, no data loss, no verb-level exploit on a default save — the seat gate shields the idle
economy). Grade: **conditional pass — do not ship the cull trigger as-is until the Mädchen-precondition question
is answered by the lead.**

Working tree note: the brief named HEAD `c6f037b`, but the actual HEAD is `2ba3952` (the Wave 200 close commit)
with uncommitted edits to `scripts/gamedev-wave.mjs`, `scripts/test-parity-manifest.json`, `src/game/gamedevWaveGate.test.ts`
and the team skill/doc files (`git status --short`). All numbers below were measured on that live tree.

## Evidence inspected

Read first (per the brief), then read in full with line anchors:

- `docs/gamedev-team/wave-98/00-synthesis.md` — the reference sixteen-seat review. Its single P0 (`manipulate` at
  `src/game/lifeSimEngine.ts:545-561`, +55 DA and +1 favour per click, no per-cycle guard) was already fixed and
  shipped in Wave 99, so it is history, not a live hole — this wave's review starts after that baseline.
- `docs/gamedev-team/REPORT_TEMPLATE.md` and `.agents/skills/lex-gamedev-team/SKILL.md` — the frozen report contract
  (H1 prefix, five headings, evidence anchor, `Unverified`, read-only footer).
- `CLAUDE.md` — commands/architecture; confirmed `npm test` = `tsx --test src/game/*.test.ts` and the single-file
  `server.ts` convention.
- `tests/e2e/fleet-manifest.test.mjs` + `tests/e2e/fleet-manifest.json` — the 3/3 fleet gate over 112 proofs (96 focused).

The four new Wave 200 modules, read in full:

- `src/game/imperatorCull.ts` — `stepImperatorCull` at `src/game/imperatorCull.ts:332-340` gates on
  `currentOfficeId !== 'imperator'` (`:334`), `lastCycle === cycle` idempotence (`:336`) and the survivor floor
  (`:337`) — **no Mädchen condition exists anywhere in the trigger path**. The Mädchen hooks that do exist are the
  help action only: `findBloodedMadchen` `:347-353`, `noteMadchenCullSlaughter` `:360-371`, `imperatorCullPlayerHelp` `:441-479`.
- `src/game/imperatorReplenish.ts` — `vetImperatorCandidate` at `:238-286` charges 75 DA and appends an agent with
  only `isImperator` (`:242`), validity (`:249-250`) and affordability (`:251-257`) checks — **no floor/cap**.
  `replenishImperatorPopulation` at `:295-366` *is* capped via `imperatorPopulationShortfall` (`:92-94`, `:303-309`).
- `src/game/imperiumPopulation.ts` — `imperiumPopulationCounts` counts `autonomousAgents.length` as citizens at
  `:230`; `slaveFieldPose` at `:178-196`; `livingImperiumSlaves` at `:199-207`.
- `src/game/jungenStageVictim.ts` — resolver `:51-68`, site router `:72-74`.
- `src/game/tortureEngine.ts` — `tortureDungeonRoster` at `:61` (the anchor the Wave 200 synthesis cites for the
  51-option citizen roster; verified present).
- `src/game/madchenKeeper.ts:96-103` — `hashUnit` is FNV-1a returning `(h>>>0)/4294967296`, i.e. `[0,1)`;
  `imperatorCullWaveSize` (`imperatorCull.ts:111-116`) does `5 + floor(roll*6)` → 5..10 inclusive, no 11 off-by-one.
- `src/game/saveSystem.ts:1309-1318` — `imperatorReplenishment` and `imperatorCull` both have normalizers, so a
  legacy save reads as an empty ledger. Confirmed present; not exercised against a persisted blob.
- `src/game/access.ts:10-12` — `isImperator` is `currentOfficeId === 'imperator'`; `'imperator'` is a real office
  (`src/game/polityEngine.ts:766`).
- `src/game/imperatorCull.test.ts:1-60` and `src/game/imperatorReplenish.test.ts` — read to confirm what the
  suites actually cover (see the RT-201-06/07 gaps).

Commands run and their actual output:

- Probe 1 (real run): a seeded campaign seated as Imperator, one `advanceGlobalCycle` →
  `citizens before=21 afterOneCycle=3 cullTotal=18 waves=3`. This is the one-cycle citizenry wipe.
- Probe 2 (real run): 30 × `vetImperatorCandidate` on a 21-citizen Imperator save with 100,000 DA →
  `after vets citizens=51 dinarii=97750 totalVetted=30` (2,250 DA spent, 30 citizens minted past the 21 floor);
  `shortfall at 21 citizens=0 affordable=0 cost/head=75`.
- `npm test` → `ℹ tests 316 · pass 316 · fail 0 · cancelled 0 · skipped 0 · todo 0` (~112 s).
- `npm run --silent test:parity` →
  `files=316 raw=29904/29904 lexical=29904/29904 nameChecks=3203 caseRows=3203 boundRows=3203 runnableRows=3203 runners=316 missingFiles=0 extraFiles=0 problems=0` + `PARITY OK`.
- `npm run lint` → exit 0 (no tsc errors).
- `./node_modules/.bin/tsx --test tests/e2e/fleet-manifest.test.mjs` → `pass 3 / fail 0`.
- `git ls-tree HEAD -- src/game/*.test.ts | wc -l` → `316` (the committed tree, not a stale narration).

Discrepancy: `docs/gamedev-team/wave-200/00-synthesis.md` headlines “320/320 unit tests” and “files=320
raw=32685”. The committed HEAD and the live tree are **316 files / 29,904 assertions**. Delta = 4 files and
2,781 assertions the synthesis over-reports.

## Findings

| ID | Sev | Evidence (`file:line` or measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| RT-201-01 | P1 | `src/game/imperatorCull.ts:332-340`; probe `21 → 3 citizens in one advanceGlobalCycle` | The requirement (m12688) makes the cull the consequence of *“if the mädchen manages to slaughter all of them”*, but `stepImperatorCull` runs every cycle at Imperator rank regardless of any Mädchen kill. Reach Imperator → every cycle deletes ~18 citizens (3 waves of 5–10) down to 3, starving the taxpayer base that W2-ECON-98-01 upkeep and the War Table depend on. Repro: `createInitialCampaign`, set `currentOfficeId:'imperator'`, `advanceGlobalCycle`. | Gate `stepImperatorCull` on a blooded Mädchen having killed this cycle (e.g. `madchenSlain > 0`), or convert the cull to an explicit player decree instead of an automatic cycle hook. Add a unit row: no cull on a cycle with zero Mädchen kills. |
| RT-201-02 | P1 | `src/game/imperatorReplenish.ts:238-286` (no cap) vs `:303-309` (floor-capped replenish); probe `30 vets → 51 citizens` | `vetImperatorCandidate` mints unlimited citizens at 75 DA each, bypassing the 21-citizen charter floor that `replenishImperatorPopulation` enforces; each mint carries `dinarii:150` and an `activeMission` (`:160-176`) so it is a self-funding population engine. Combined with RT-201-01 the surplus is culled next cycle, burning 75 DA/head (2,250 DA wasted in the probe). | Cap `vetImperatorCandidate` at `IMPERATOR_POPULATION_FLOOR` (or a documented ceiling) and refuse once `autonomousAgents.length >= IMPERATOR_POPULATION_FLOOR`. Add a CASES row asserting a 25th vet is refused. |
| RT-201-03 | P2 | `src/game/imperatorCull.ts:441-479` (help path) vs `IMPERATOR_CULL_SURVIVORS = 3` at `:44` | `imperatorCullPlayerHelp` checks only that a victim exists (`imperatorCullHelpReadiness` `:404-413`, `victim = …find` `:446`), never the survivor floor, so the player can pay 12 DA/cycle to drive the citizenry below 3 — to 0. Repro: seat, cull to 3, enrol a blooded Mädchen, call `imperatorCullPlayerHelp` three cycles. | Refuse help when `livingImperatorCullCitizens.length <= IMPERATOR_CULL_SURVIVORS`. Add a row: the last 3 citizens cannot be helped off the board. |
| RT-201-04 | P2 | `src/game/imperatorCull.ts:201-228` (`cullCitizen`) vs `types.ts:2527` (`partnerAgentId?`) | `cullCitizen` scrubs swarms, courtship, accusations and ally support but leaves a surviving citizen's `activeMission.partnerAgentId` pointing at the culled id, and never clears a council/office seat the victim held. Dangling references — no crash today, but a future render/NaN fault. | Add a cleanup pass over surviving agents' `activeMission.partnerAgentId` and any office/council slot the victim occupied; mirror the spouse scrub proven at `beastLabEngine.test.ts:322-323`. |
| RT-201-05 | P2 | `src/game/imperatorCull.ts:360-371` (`noteMadchenCullSlaughter`) | `noteMadchenCullSlaughter` increments `madchenSlain` and edits `lastSurvivorIds` for **any** non-empty `victimId` — no check that the id is a living citizen — so a stray/duplicate kill feed double-counts the ledger that RT-201-01's fix would gate on. | Validate `victimId` against `autonomousAgents` before mutating the ledger; add a row: an unknown id is a no-op. |
| RT-201-06 | P2 | `docs/gamedev-team/wave-200/00-synthesis.md` headline vs `scripts/test-parity-manifest.json` baseline (`files:316`, `assertCallsRaw:29904`) | The Wave 200 synthesis claims “320/320” and “32,685” but the committed tree is 316 files / 29,904 assertions. The gate and parity are green at 316, so this is test-truth/report-accuracy drift, not a red suite — but a future wave could copy the wrong baseline and “restore” phantom files. | Reconcile the synthesis number to `files:316` / `assertCallsRaw:29904`, or name the four removed files; never refresh the manifest to turn a red run green. |

**Already strong (keep).**

- Determinism is sound: `hashUnit` (`madchenKeeper.ts:96-103`) is FNV-1a over `[0,1)` and `imperatorCullWaveSize`
  maps it to 5..10 with no off-by-one.
- The player is exempt by reserved id and by name (`isImperatorCullExempt`, `imperatorCull.ts:90-100`).
- Legacy-save normalizers exist for both new ledgers (`saveSystem.ts:1309-1318`).
- The seat gate correctly shields a default pre-Imperator campaign (`imperatorCull.ts:334`), so the idle economy
  W2-ECON-98-01 protects stays intact until Imperator rank.
- The engines are pure TS with zero React, and the whole unit fleet, parity and lint are green at 316.
- The Jungen victim resolver (`jungenStageVictim.ts:51-68`) and site router (`:72-74`) are clean, single-source and
  already unit-tested (6 CASES rows).
- The population proof the Wave 200 synthesis cites (21 citizens, 4 authorities, 1 hologram, total 26) matches
  `imperiumPopulationCounts` at `imperiumPopulation.ts:227-235`: `citizens + authorities + slaves + holograms`.
- The cull's wave arithmetic never over-rolls: `IMPERATOR_CULL_WAVE_MIN/MAX` (`imperatorCull.ts:42-45`) and the
  survivor floor (`IMPERATOR_CULL_SURVIVORS = 3`) are exported constants the tests pin, not magic numbers buried in the loop.
- No P0 was found: no crash, no data loss, no verb-level exploit reachable from a default (pre-Imperator) save, and the
  seat gate keeps the idle economy out of the cull's path until the player ascends.

**What test is missing (the seat's question).** No unit row asserts the m12688 Mädchen precondition on the cull
(so RT-201-01 is silent). No unit row bounds `vetImperatorCandidate` at the floor. No integration test runs
`advanceGlobalCycle` at Imperator rank and asserts the citizenry does not collapse to 3 with zero Mädchen kills.
No browser proof observes the cull, the replenish panel or a pet/beast/slave Jungen stage in Chrome (the Wave 200
synthesis records the pet/beast/slave stage E2E died on CDP WebSocket 1006 under host load; no assertion failed, but
no green browser evidence exists either).

## Wave-2 task

### W2-RT-201-01 — Make the Imperator's cull conditional and cap vetting

- **Goal:** The cull no longer fires automatically every cycle at Imperator rank; it fires only when a blooded
  Mädchen has actually slaughtered the citizenry (the m12688 precondition), and `vetImperatorCandidate` stops at the
  21-citizen floor so the cull→replenish treadmill cannot burn 1,350 DA/cycle.
- **Files:** `src/game/imperatorCull.ts` (gate `stepImperatorCull` on `madchenSlain > 0` this cycle or an explicit
  decree; add the survivor-floor guard to `imperatorCullPlayerHelp`; validate `noteMadchenCullSlaughter`),
  `src/game/imperatorReplenish.ts` (cap `vetImperatorCandidate` at `IMPERATOR_POPULATION_FLOOR`),
  `src/game/imperatorCull.test.ts`, `src/game/imperatorReplenish.test.ts`, `docs/civic-life-and-quarter.md` (one sentence).
- **Acceptance:** (1) `advanceGlobalCycle` on a seated Imperator campaign with `madchenSlain === 0` leaves
  `autonomousAgents.length` unchanged; with a blooded Mädchen and one kill, the cull runs once.
  (2) The 25th `vetImperatorCandidate` on a 21-citizen save returns `ok:false` and leaves state deep-equal.
  (3) `imperatorCullPlayerHelp` refuses once `living <= 3`.
  (4) `./node_modules/.bin/tsx --test src/game/imperatorCull.test.ts src/game/imperatorReplenish.test.ts` exit 0;
  `npm run lint` exit 0; `npm run --silent test:parity` PARITY OK after the lead refreshes the manifest (rows added, never gutted).
- **Out of scope:** Mädchen victim-kind extension (`madchenTargetList` slaves; `resolveStageSlot` pet/beast), the
  browser proof of pet/beast/slave stages (carried W2-STAGE-200-01), economy re-tuning beyond the cap, any 2D dashboard.
- **Runner-up / next:** W2-RT-201-02 — browser-prove the cull and replenish panels in Chrome (`data-testid` markers
  at `src/components/PolityView.tsx:2721,2734,2761,2774`) and the Jungen stage on a pet, beast and slave victim
  (assert `data-stage-victim-kind`/`species`), which Wave 200 left unit-proven but not browser-proven.

## Confidence

- **High** on the engine facts: I read all four new modules in full, ran the full unit fleet, parity, lint and
  fleet-manifest, and both probes executed and printed the numbers cited above.
- **Medium** on the severity of RT-201-01/02: the trigger semantics rest on the m12688 wording I could not read
  verbatim in-tree; the synthesis records the automatic-cycle reading as “captain Option A”, so the lead may already
  accept it — but no test pins it, which is exactly the gap this report names.
- **Low** on the dangling-reference blast radius (RT-201-04): I did not trace every consumer of `partnerAgentId` or
  the council-seat structure to prove a visible fault, only that the cleanup is absent.

**Unverified:** I did not run any browser/Chrome E2E; did not run `npm run build`; did not run the wave gate
`node scripts/gamedev-wave.mjs --wave 201` (it would fail-closed on the 15 missing seat reports by design); did not
exercise a persisted localStorage save blob through the normalizer; and did not read the full m12688 requirement text
outside the synthesis summary.

Read-only review; no app/tests/git changes, no files changed except this report.
