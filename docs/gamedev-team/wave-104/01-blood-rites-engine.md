# Wave 104 — Blood-rites engine report

Lane: w104-bloodrites · engine engineer · 2026-12-25 · working tree on top of HEAD `ccca166`
Workspace: `/Users/damientrog/antigravity/Lex-Atlantis-Imperium`

## Verdict

**PASS (engine lane).** The Elite ladder is re-specified as four milestones — First Blood (unchanged),
Second Blood (two Unterkind slain in ONE bout), Third Blood (one beast + three Unterkind in ONE bout) and
Fourth Blood (near-berserk at bloodlust ≥ 90 → a seeded rampage → `graduated: true`). The old
`bloodlust 30/45/60 + fatality/humiliation` gates are gone from the record logic, the views and the
settlement; the legacy counters are still recorded and read. Rite 4 is resolved by the new pure
`stepMadchenRampage` and never by a bout verdict.

| Check | Result |
| --- | --- |
| `npm run lint` | exit 0 (`tsc --noEmit`, clean) |
| Focused suite (4 files) | **all pass** — madchenBloodRites 13 cases, madchenRampage 7 tests, madchenKeeper 16 cases, madchenOperations 20 cases |
| `npm test` | **273 tests / 272 pass / 1 fail** — the one fail is a pre-existing Wave-103 stale case in `progressionGuide.test.ts` (see Residuals); no assetProvenance GLB-sha red appeared in this run |
| Dependent suites | firstBloodAftermath 11, demoWalkthrough 4, chanceryVeil 10, madchenEngine 9, madchenTraining 12 — all pass |

## Wave-2 task

`W2-MADCHEN-HUNGER-104` redesign of the Elite blood-rites, agreed with the owner on 2026-12-25 after
the Wave-103 hunger flip (arena wins *ease* bloodlust by 8, so the old thresholds were unreachable):
Rite 1 keep; Rite 2 = a single bout that slays two Unterkind; Rite 3 = a single bout against one beast
and three Unterkind together; Rite 4 = a scripted near-berserk (≥ 90) rampage that randomly picks
victims from citizens / spouse / heirs / pets, slays or humiliates each, then graduates her to Elite.
The gate is now the rite-bout milestones, not fatality/humiliation counts. Settlement must keep the
`lastBoutId` dedup and the Wave-103 beast/pet crowd-favour credit. The settlement signature stays
backward compatible (new optional 6th parameter). No `Math.random()` in the engine — the draw is seeded.

## Confidence

**High** for the engine contract and the unit evidence; **medium** for the wider integration surface,
because the Wave-103 polarity flip left two UI/guide copy paths stale (see Residuals) that are outside
this lane's file scope and were **not** rewritten. The ladder itself is pure, deterministic and fully
covered by the focused suites. The old six-bout E2E script was not run and predates this ladder.

## Files changed

| File | Change |
| --- | --- |
| `src/game/types.ts` | `SpectatorBout` gains optional `bloodRite?: 2 \| 3` and `victims?: Array<{ kind: 'unterkind' \| 'beast'; id: string; name: string; gender?: 'male' \| 'female' }>` (both optional → save-compat; `victim` untouched) |
| `src/game/madchenBloodRites.ts` | rewritten: `MADCHEN_RAMPAGE_BLOODLUST = 90`, 4 new `MADCHEN_BLOOD_RITES` defs, new views, `madchenBloodRites` / `nextMadchenBloodRite` / `madchenBloodRiteRequirementLine`, `recordMadchenBloodRiteBout` (new optional 6th param) |
| `src/game/madchenRampage.ts` | **new** (194 lines): `runMadchenRampage`, `stepMadchenRampage`, constants, seeded victim draw and consequences |
| `src/game/strategyEngine.ts` | import `stepMadchenRampage`; settlement call passes `outcome.spectatorBout` as 6th arg; `bloodProgress` uses `nextRite.charge`; cycle chain is `stepMadchenHell(stepMadchenRampage(stepMadchenKeeper(stepMadchenHunger(cycled))))` |
| `src/game/progressionGuide.ts` | Mädchen guide title/detail now use `nextRite.charge` (was dead `fatalities`/`humiliations`/`bloodlust` fields) |
| `src/game/demoWalkthrough.ts` | `madchen_training` step plays the four milestones (First Blood, bloodRite 2 bout, bloodRite 3 bout, then bloodlust 90 → `stepMadchenRampage`) instead of six verdicts |
| `src/game/madchenBloodRites.test.ts` | rewritten, 13 cases (rite 1/2/3 gates, views/labels, legacy records, E4 crowd favour, dedup) |
| `src/game/madchenRampage.test.ts` | **new**, 7 tests (eligibility, non-fire cases, consequences, determinism, pipeline form) |
| `src/game/firstBloodAftermath.test.ts` | expectations re-pinned to the new `nextRiteRequirements` (single row per milestone), Wave-103 ease values |
| `src/game/progressionGuide.test.ts` | title regex re-pinned to the new Fourth Blood charge (~line 315) |
| `src/game/chanceryVeil.test.ts` | stale Wave-103 chance formula re-pinned: `0.62 − (50−15)×0.004` (was `0.62 + 50×0.003`) |
| `docs/madchen-blood-rites.md` | ladder section rewritten to the four-milestone model; old six-victory ledger marked historical; `−8` later-win bloodlust wording |
| `DOCUMENTATION.md` | the `docs/madchen-blood-rites.md` row now describes the Wave-104 ladder instead of 30/45/60 thresholds |
| `docs/gamedev-team/wave-104/01-blood-rites-engine.md` | this report |

`scripts/test-parity-manifest.json` was **not** touched (lead-owned). No commit was made.

## The four rites — exact definitions

`MADCHEN_BLOOD_RITES` (`src/game/madchenBloodRites.ts:56–61`), type `{ number; id; title; charge; bloodlust? }`:

| # | id / title | `charge` (verbatim) |
| ---: | --- | --- |
| 1 | `first-blood` · First Blood | `Defeat the arena's male Unterkind in the Ludi Unterkind bout.` |
| 2 | `second-blood` · Second Blood | `Slay two Unterkind in a single bout — a double execution.` |
| 3 | `third-blood` · Third Blood | `Slay a beast and three Unterkind together in a single bout.` |
| 4 | `fourth-blood` · Fourth Blood | `Near-berserk (bloodlust ≥ 90), her rampage resolves and she graduates Elite.` (def carries `bloodlust: MADCHEN_RAMPAGE_BLOODLUST = 90`) |

The old `bloodlust`/`fatalities`/`humiliations` fields on the defs are gone; only the optional
`bloodlust?` (used by rite 4) remains. Requirements per view (`madchenBloodRites(heir)`):

- Rite 1: `[ 'Slay the male Unterkind', current = sealed ? 1 : 0, required 1 ]`
- Rite 2: `[ 'Slay two Unterkind in one bout', 1/1 once sealed ]`
- Rite 3: `[ 'Slay a beast and three Unterkind in one bout', 1/1 once sealed ]`
- Rite 4: `[ 'Bloodlust', current = madchenBloodlust(heir), required = 90, met = current ≥ 90 ]`

`madchenBloodRiteRequirementLine(mission)` joins them as `Label current/required[ ✓]` with ` · `.
`madchenBloodRiteRecord(heir)` still floors `completed` at 1 when `firstBloodCycle` is set and at 4 for
a legacy graduate, clamps `completed` 0..4, and still returns `fatalities`, `humiliations` and
`lastBoutId` (legacy reads kept, but they gate nothing).

## Settlement rules (`recordMadchenBloodRiteBout`)

Signature (backward compatible): `recordMadchenBloodRiteBout(campaign, heirId, verdict, boutId?,
opponentClass?, bout?: Pick<SpectatorBout, 'bloodRite' | 'victims'>)`.

- Unchanged: early return when the heir is not enrolled or has no `firstBloodCycle`; `lastBoutId` dedup
  (same bout id re-settled → input returned); the Wave-103 beast/pet slay crowd-favour credit
  (`+MADCHEN_BEAST_PET_SLAY_GLORY = 2`, clamped 0..100, via `opponentClass` or the pending arena
  request's `gloryClass`/`class`); the pending arena-request latch is consumed by any settled bout.
- `fatalities`/`humiliations` still tick (`slay` / `humiliate`), but no longer advance any rite.
- `completed` moves only in three ways: legacy floors in the record (first blood, graduate), and now
  `verdict === 'slay' && bout?.bloodRite === 2` → `max(completed, 2)`;
  `verdict === 'slay' && bout?.bloodRite === 3` → `max(completed, 3)`. Never backwards.
- A humiliation on a marked bout does not seal it; an ordinary single-victim slay (any count,
  separately) never moves `completed` past 1. Rite 4 is never written here.
- `strategyEngine.ts:3999` now calls
  `recordMadchenBloodRiteBout(next, heirKey, outcome.spectacleVerdict, outcome.spectatorBout.boutId, undefined, outcome.spectatorBout)`;
  `spectacleInterventions.ts` (4-arg familicide call) and `demoWalkthrough` needed no change to the
  signature (demo just passes the new metadata).

## Rampage mechanics (`src/game/madchenRampage.ts`)

`runMadchenRampage(campaign, opts?: { roll?: number }) → { state, rampages: MadchenRampageRecord[] }`;
`stepMadchenRampage(campaign, opts?) → CampaignState` (cycle form, `opts.roll` = 0..1 master roll).
For each heir: enrolled && !graduated && `madchenBloodRiteRecord(heir).completed >= 3` &&
`madchenBloodlust(heir) >= MADCHEN_RAMPAGE_BLOODLUST (90)` → exactly ONE rampage.

- Seed: `` `${campaign.cycle}|${heir.id}|madchen-rampage` ``; master = `opts.roll ?? hashUnit(seed)`
  (reuses `hashUnit` from `madchenKeeper`, no `Math.random`). Count = `min(pool, max(1, 1 + floor(master × 4)))`
  with `MADCHEN_RAMPAGE_MAX_VICTIMS = 4`.
- Pool, fixed order: 4 anonymous citizens (`a Subura fishmonger`, `a Cloaca fuller`, `a Potter's Row
  potter`, `a Forum baker`) → the consort (`consortTarget`) → the other heirs → `campaign.pets`.
  Victims ranked by `hashUnit(`${seed}|victim|${i}|${kind}|${id}`)`, fate by
  `hashUnit(`${seed}|fate|${kind}|${id}|${rank}`) < 0.5 ? 'slay' : 'humiliate'`.
- Per victim: `imperialSuspicion += MADCHEN_RAMPAGE_SUSPICION (6)`; the girl's `madchen.heat += 5`
  (cap 100); one `recordDeed`: spouse slay → `familicide` / humiliate → `spouse_beater`; heir slay →
  `fratricide` / humiliate → `torture`; citizen or pet slay → `execution` / humiliate → `torture`
  (note: `<heirName>, near-berserk, slew|humiliated <name> (<kind>).`).
- Slay execution: spouse/heir via `consumeSentient(state, id, 'spouse'|'heir', cause)`; a pet is
  removed from `pets` (clears `activePetId` if it was the active pet) and `recordRemains(
  { name, kind: 'other', cause })`. `dynasty.fear += MADCHEN_RAMPAGE_FEAR (8)` for a slain spouse /
  heir / pet and for a humiliated spouse / heir.
- After the victims: `graduated: true` and `bloodRites = { ...madchenBloodRiteRecord(h), completed: 4 }`
  (no separate graduation purse — documented in the source).
- Wired at `strategyEngine.ts:4802`:
  `stepMadchenHell(stepMadchenRampage(stepMadchenKeeper(stepMadchenHunger(cycled))))`.

## Tests

`src/game/madchenBloodRites.test.ts` (13 cases, rewritten): First Blood seals on the male Unterkind
bout; ordinary single slays / humiliations never pass 1 (two separate single slays do NOT make Second
Blood); Second Blood only on a `bloodRite: 2` bout slay (humiliation on a marked bout does not seal);
Third Blood only on a `bloodRite: 3` bout slay (a single Unterkind or beast-only slay does not);
the views/chips/charge text and requirement line; legacy record floors; beast/pet crowd favour E4;
`lastBoutId` dedup; a three-blood girl is still not graduated.

`src/game/madchenRampage.test.ts` (7 tests, new): eligible ≥ 90 with rites 1–3 rampages once,
`graduated: true`, `completed = 4`; below 90 no fire; before rites 1–3 no fire; already graduated no
fire; consequences (suspicion +6/victim, heat +5/victim, one deed per victim, slain household removed,
fear +8 for household violence); deterministic for a fixed campaign/roll; `stepMadchenRampage` returns
the state only.

Also re-pinned: `firstBloodAftermath.test.ts` (11 cases) to the milestone requirement rows and the
Wave-103 −8 ease; `demoWalkthrough.test.ts` (4 cases) now drives the four-milestone step;
`progressionGuide.test.ts` rite-4 title; `chanceryVeil.test.ts` excess-penalty formula.

## Residuals / known issues (not Wave-104 scope)

1. **Wave-103 guide copy is stale and one test still fails.** `progressionGuide.test.ts` case
   “W2-ONBOARD-01: at BL 22 … Feed the ledger offers the 3 wins” still expects the old
   “Win more arena bouts to feed the ledger” copy. Wave-103 changed readiness to
   “…She is too calm to take this work — let her hunger rise.” and made wins *ease* bloodlust, but
   `progressionGuide.ts:682,686,394` still says “feed the ledger — N wins to go” and
   `MadchenOperationsPanel.tsx:236,239` still says “each win adds 8 bloodlust”. That guidance now
   contradicts the engine. **Not fixed here** (Wave-103 progression/copy lane); it needs a
   follow-up decision (hunger-framed guide copy), and its test must be re-pinned then.
   I did repair `chanceryVeil.test.ts`'s stale formula (0.62 + 50×0.003 → 0.62 − 35×0.004) so the
   suite reflects the Wave-103 excess-penalty engine.
2. **`tests/e2e/madchen-blood-rites.mjs` is stale** — it drives the old six-bout ladder
   (two slays / two humiliations …) and was not updated or run here (npm test does not run E2E).
3. **Stale prose**: `MadchenOperationsPanel.tsx:18,46` still describes “four bloods (slay +
   humiliation verdicts behind rising …)”; `strategyEngine.ts:4042` briefing says “bloodlust rises to
   N” although ordinary wins now ease it. Left untouched (Wave-103 copy drift).
4. `npm test` shows no assetProvenance GLB-sha red in this run; the full-suite red is item 1 only.

## Verification commands

- `npm run lint` → exit 0.
- `./node_modules/.bin/tsx --test src/game/madchenBloodRites.test.ts src/game/madchenRampage.test.ts src/game/madchenOperations.test.ts src/game/madchenKeeper.test.ts` → all pass (10 test entries: 13 + 7 + 20 + 16 cases).
- `npm test` → 273 tests: 272 pass, 1 fail (progressionGuide.test.ts — item 1 above).
- `./node_modules/.bin/tsx --test src/game/firstBloodAftermath.test.ts src/game/demoWalkthrough.test.ts src/game/chanceryVeil.test.ts src/game/madchenEngine.test.ts src/game/madchenTraining.test.ts` → all pass.
