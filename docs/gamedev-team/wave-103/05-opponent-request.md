# Wave 103 — Opponent-Request report

Lane D · w103-opponents · task-109 · E4 (arena opponent-request)
2026-12-25 · HEAD ccca166 + shared lane working tree
Shared worktree: peers were editing `types.ts` (lanes A/C/E) and `arenaCallings.ts` was in this lane's write scope but not needed; this lane's `types.ts` addition is the additive E4 block at `:514–545` plus `madchen.arenaRequests?` at `:608–609`.

## Verdict

**PASS for E4 within the lane's file scope.** `src/game/madchenArenaRequest.ts` is a new pure engine: `requestMadchenOpponent(campaign, heirId, class)` resolves a class-appropriate opponent (arenaFoes stock/champions, the household's tamed pets, or the Ludi's male Unterkind via `madchenFirstBloodOpponent`), spends class-scaled bloodlust, and writes a single `pending` request latch on the heir that `madchenArenaRequestBoutSetup` turns into the next spectacle card. `recordMadchenBloodRiteBout` now credits beast/pet slays with **+2 crowd favour** (`arenaRecord.crowdFervor`, cap 100) and consumes the latch at settlement.

| Item | One-line verdict |
| --- | --- |
| Entry point | `requestMadchenOpponent(campaign, heirId, opponentClass)` → `{ ok, state, class, message, opponent?, pending?, bloodlustBefore/Spent/After, firstBlood }`; refusals return the same campaign object. |
| Tier doors | captives: enrolled (pre-First-Blood card = Ludi Unterkind; stock captives at First Blood) · beasts: lust ≥30 OR Beastmastery ≥1 · pets: lust ≥50 · named rivals: lust ≥75 OR legend tier ≥2 · anything: legend tier ≥3. |
| Bloodlust cost | captives 5 · beasts 10 · pets 15 · named_rivals 20 · anything 25; clamped at 0/100; a refusal spends nothing. |
| Pools | 2 captives + Unterkind pre-First-Blood; 4 arenaFoes beasts; tamed `origin:'Pet'` roster pets else 3 stock pets; 5 `ARENA_RIVAL_CHAMPIONS`; anything = all of them + `Chimeric Arena Horror`. |
| Latch | `madchen.arenaRequests { pending?, requests?, lastClass? }`; deterministic rotation `index = requests % pool.length`; re-request replaces the one pending; `requests` counts every accepted request. |
| Bout setup | `madchenArenaRequestBoutSetup` → `{ class, category, fighter, opponent, victim?, usesUnterkindVictim }`; only the Unterkind has a legacy `SpectatorBout.victim` shape. |
| Blood-rite feed | slay/humiliate tallies unchanged for every class; beast/pet slays add +2 glory via explicit 5th arg or the pending latch's `gloryClass`; pending is cleared on settlement and kept on dedupe replay. |
| Verify | `npm run lint` exit 0 · `madchenArenaRequest.test.ts` **8/8** (202 assertions) · `madchenBloodRites.test.ts` **11/11** (108 assertions, was 8/79) · related suites 53/53 · full `npm test` 261/266 files, 5 failures outside this lane (missing GLB fixtures + progressionGuide UI; F10). |

## Evidence inspected

- `docs/gamedev-team/wave-103/00-design.md` §E4 (`:45–52`), §E5 (`:54–61`), cross-cutting (`:73–91`), lane map (`:88`).
- `src/game/madchenArenaRequest.ts` (new, 575 lines): constants `:41–63`, class defs `:66–98`, `isMadchenOpponentClass` `:100`, option type `:105–117`, pools `:119–146` + `:199–226`, unlock `:229–250`, unlock view `:253–340`, normalizer `:344–385`, `requestMadchenOpponent` `:425–503`, `clearMadchenArenaRequest` `:506–521`, `madchenArenaRequestBoutSetup` `:549–575`.
- `src/game/madchenBloodRites.ts`: `MADCHEN_BEAST_PET_SLAY_GLORY = 2` `:21`, glory helper `:23–25`, `recordMadchenBloodRiteBout` `:187–238` (credit class `:198–203`, crowdFervor cap `:204–211`, latch clear `:228–234`). Existing behaviour (rites table, First Blood, resolver, dedupe) was read at HEAD and left intact.
- `src/game/types.ts`: new `MadchenOpponentClass`, `MadchenGloryOpponentClass`, `MadchenOpponentPool`, `MadchenArenaRequestPending`, `MadchenArenaRequestsRecord` (`:514–545`), `DynastyHeir.madchen.arenaRequests?` (`:608–609`).
- `src/game/warProfessionEngine.ts` (lane A): `MADCHEN_LEGEND_RANKS` tiers 0 knife / 1 silent_knife (5 ops) / 2 night_regulator (15 ops or 3 assassinations) / 3 legend (30 ops or 8 assassinations); `MADCHEN_LEGEND_REQUEST_ANYTHING_TIER = 2` `:105`; `madchenLegendRank` `:152–175`; `madchenLegendUnlocksRequestAnything` `:179–181` (tier ≥ 2).
- `src/game/madchenTraining.ts` (lane A, read only): `madchenBeastmasteryUnlocked(heir)` `:158–160` (level ≥1), `madchenBeastBoutDamageMultiplier` `:163–165` (×1.1) — the multiplier is for the bout's damage path, not this request engine.
- `src/game/arenaFoes.ts`: `ARENA_RIVAL_CHAMPIONS` `:44–62` (5 named champions with `key`), `ARENA_NON_CHAMPION_NAMES` `:65–75` (wolves, cockerels, Rival Captive, Mädchen Cadet, Chimeric Arena Horror), `arenaRivalKeyForName` `:95–98`.
- `src/game/madchenBloodRites.ts` pre-existing: `madchenFirstBloodOpponent` `:41–46` (first male `campaign.unterkind`, else `MADCHEN_FIRST_BLOOD_FALLBACK`), `MADCHEN_FIRST_BLOOD_NO_CANDIDATE` `:49`, `madchenBloodRiteRecord` `:111–121`, `recordMadchenBloodRiteBout` signature `:166–172`.
- `src/game/madchenOperations.ts` (lane B, read only): `madchenBloodlust` (clamped 0–100), `recordMadchenArenaVictory` spreads `...madchen` (`:210–214`) so `arenaRequests` survives a win, and does not touch `crowdFervor`; `recordArenaGlory` precedent is `MADCHEN_GRADUATE_GLORY = 5` added to `arenaRecord.crowdFervor` in `madchenEngine.ts` (capped 100).
- `src/game/strategyEngine.ts` (read only): settlement order `recordMadchenArenaVictory(next, heirKey, …)` then `recordMadchenBloodRiteBout(next, heirKey, outcome.spectacleVerdict, outcome.spectatorBout.boutId)` then `graduateMadchenIfReady`. Because the latch lives on the heir, the **existing settlement call already consumes it with no strategyEngine edit**; the defeat branch returns early, so `clearMadchenArenaRequest` exists for the launcher.
- `src/game/combatEngine.ts` (read only): `createCombatEncounter` only special-cases a `madchen` fighter with a `victim` into `enemy_bout_unterkind`; spectator categories pick opponents from `boutOpponents` (stock/poultry/ludi/captivi/monstrum include the same names). No non-Unterkind `victim` kind is accepted — this is the lead's wiring seam.
- `src/game/types.ts` `BeastCompanion` (`:682–719`: `id, name, origin:'Pet'|'Wild Beast', tamed`); `SpectatorBout` (`:2829–2861`: 12 categories, `fighter.kind 'madchen'`, `victim.kind 'asylum'|'prisoner'|'unterkind'`); `ArenaRecord.crowdFervor` 0–100 (`:1263–1267`).
- Tests: `src/game/madchenArenaRequest.test.ts` (new, 552 lines, 8 cases, 202 assertions), `src/game/madchenBloodRites.test.ts` (444 lines, 11 cases, 108 assertions).
- `scripts/consolidate-tests.mjs --count` (numbers below), `scripts/test-parity-manifest.json` (read only; **not edited**).

## Findings

### F1 — Tier gates open exactly at their thresholds (`madchenOpponentClassUnlocked`)

| Class | Opens when | Evidence in tests |
| --- | --- | --- |
| captives | always for an enrolled Mädchen; the stock names arrive at First Blood | doors `[true,false,false,false,false]` at lust 0; pool `[Unterkind]` → `[Rival Captive, Mädchen Cadet]` once sealed |
| beasts | `bloodlust ≥ 30` OR `madchenBeastmasteryUnlocked(heir)` | 29 locked / 30 open; Beastmastery 1 at lust 0 open, pets still locked |
| pets | `bloodlust ≥ 50` | 49 locked / 50 open; beasts need not be open? they are, since 50 > 30 |
| named_rivals | `bloodlust ≥ 75` OR `madchenLegendUnlocksRequestAnything` (tier ≥ 2) | 74/75 boundary; tier-2 graduate at lust 0 has `[captives, named_rivals]` open |
| anything | `madchenLegendRank(...).tier ≥ 3` (Legend) | tier-2 locked, tier-3 open at lust 0; tier 3 at lust 50 opens all five |

- **Mapping note (deliberate):** Lane A's helper `madchenLegendUnlocksRequestAnything` fires at **tier 2** while E4 reserves the *anything class* for **tier 3**. This lane uses the helper for **named_rivals** (tier 2) and `madchenLegendRank(...).tier >= MADCHEN_ANYTHING_OPPONENT_LEGEND_TIER (3)` for **anything**. The label "request anything" at tier 2 is legacy wording; E4's explicit ladder wins here.
- Non-enrolled heirs, unknown heirs and unknown classes read **locked** everywhere (`madchenOpponentClassUnlocked` false, pool `[]`).

### F2 — "Captives at First Blood": the pre-First-Blood captives card IS the male Unterkind

- The brief says both "captives (Rival Captive, Mädchen Cadet) at first blood" and "reuse `madchenFirstBloodOpponent` for the Unterkind". Reconciled as: the captives tier is the entry tier (unlocked from enrolment); while `madchenBloodRiteRecord(heir).completed < 1` its pool is the single card `madchenFirstBloodOpponent(campaign)` in category `unterkind_practice` (`firstBlood: true`), and the moment First Blood is sealed the same class's pool is exactly `['Rival Captive', 'Mädchen Cadet']` in `captivi_arena`. The test stages that card through `requestMadchenOpponent → recordMadchenArenaVictory → recordMadchenBloodRiteBout`, proving the pool flips at First Blood and the latch is consumed.
- Male-only: a female child is never resolved (the reused helper skips girls) — the test puts a female child first in `campaign.unterkind` and still gets the male; with no boy the arena supplies `{ id: 'arena_unterkind_orphan', name: 'Unterkind Orphan', gender: 'male' }`.
- Other classes do not resolve a male child; only the captives pre-First-Blood pool does.

### F3 — Pools come from existing data, never invented champion names

- **beasts**: `Starved Arena Wolf`, `Ravenous Dire Wolf` (`beast_venatio`) and `Starved Cockerel`, `Battle-Fed Rooster` (`poultry_spectacle`) — all verified members of `ARENA_NON_CHAMPION_NAMES`; each option carries `gloryClass: 'beasts'`.
- **named_rivals**: the five `ARENA_RIVAL_CHAMPIONS` by canonical `name` and `key`; category `captivi_arena`; no `gloryClass` (a champion slay is not a beast/pet slay).
- **pets**: `campaign.pets` filtered to `tamed === true && origin === 'Pet'` and sorted by id; ids `pet:<rosterId>`, category `beast_venatio`, `gloryClass: 'pets'`, `fromRoster: true`. A tamed `origin:'Wild Beast'` and an untamed pet are excluded (tested). Empty household → `MADCHEN_STOCK_PET_NAMES = ['Household Hound','Alley Cat','Temple Familiar']` (`fromRoster` absent). The seed campaign ships one tamed Pet (Brutus), so the stock fallback is only reached with no tamed house pet — tests pass `pets: []` explicitly for that branch.
- **anything**: captives + 4 beasts + pets (roster or stock) + 5 named rivals + `Chimeric Arena Horror` (`chimeric_horror`, `monstrum_match`, no glory) — 15 options in the test fixture, no duplicates; all stock names covered by an inclusion assertion.
- Option ids: `arenaRivalKeyForName(name)` (`foe:<slug>`), or the roster id for the Unterkind / `pet:<id>` for a pet. Rotation is `requests % pool.length` where `requests` is the *validated* count read by `madchenArenaRequestsForHeir` (garbage → 0).

### F4 — Request economics and the latch

- Costs: **5 / 10 / 15 / 20 / 25** for captives / beasts / pets / named_rivals / anything; the test loops all five at lust 100 and asserts before/spent/after plus the written `madchen.bloodlust`. Short purse: lust 2 requesting captives → spent 2, after 0 (never negative); lust 130 normalizes to before 100 → after 95. `MADCHEN_BLOODLUST_MAX` (100) is the upper clamp.
- On success: the heir's `madchen` is copied with the new `bloodlust`, `arenaRequests = { ...record, pending, requests: requests + 1, lastClass }`, and `campaign.markusBriefing = message` (`"<name> requests <class>: the arena sends <opponent>. Bloodlust −<n> (<before> → <after>)."`). The pending snapshot holds `class, opponentId, opponentName, opponentPool, category, firstBlood, gloryClass?, cycle`.
- On refusal: `ok:false, reason = message`, `state === campaign` (same object), `bloodlustSpent 0`, no latch; refused cases tested: locked class (lust 29 beasts), unknown class, unenrolled heir (message = `Enrol a daughter in the Atlantis Mädchen first.`), unknown heir, and an unknown class pool.
- Re-request replaces the single `pending` (second beasts request → `Ravenous Dire Wolf`, `requests: 2`); `clearMadchenArenaRequest` removes `pending` but keeps `requests`/`lastClass`, so the next request continues the rotation (`Starved Cockerel` after two requests + clear; tested) and is a no-op (same reference) when there is nothing to clear or the heir is unknown.

### F5 — Bout setup is the launcher seam (only Unterkind is launchable today)

- `madchenArenaRequestBoutSetup(campaign, heirId)` returns `null` without a pending request; otherwise `{ class, category, fighter: { kind:'madchen', id, name, heirId }, opponent: { id, name, pool, firstBlood, gloryClass? }, victim?, usesUnterkindVictim }`.
- For the pre-First-Blood captives card `usesUnterkindVictim === true` and `victim === { kind:'unterkind', id, name, gender:'male' }` — byte-shape compatible with the existing `launchSpectatorBout`/`createCombatEncounter` path. For **every other class** `usesUnterkindVictim === false`, `victim` is absent and the launcher must build the opponent from `opponent` (category + name/id); `combatEngine.createCombatEncounter` does not yet accept captives/beasts/pets/champions/chimeric as the `victim`, and `boutOpponents` would pick a stock card only by category, not by the requested name. This is documented as the Wave-2 wiring task, not hidden.
- The state machine is a single latch: only one pending request per heir, replaced by a newer request. Settlement clears it; the defeat path in `strategyEngine` does not settle, so the launcher should call `clearMadchenArenaRequest` on defeat/abandon to avoid a stale card.

### F6 — Blood-rite feed: tally unchanged, beast/pet slays add +2 crowd favour

- `recordMadchenBloodRiteBout(campaign, heirId, verdict, boutId?, opponentClass?)` — the 5th argument is **optional and additive**; all existing call sites compile and behave as before (verified: `warProfessionEngine`, `madchenEngine`, `madchenOperations` suites).
- Credit rule: `creditClass = opponentClass !== undefined ? gloryClassOf(opponentClass) : gloryClassOf(pending.gloryClass) ?? gloryClassOf(pending.class)`; `beastOrPetSlay = verdict === 'slay' && creditClass !== undefined`. So an explicit `'beasts' | 'pets'` credits; an explicit `'anything'` or `'named_rivals'` does not; with no explicit arg the pending request's `gloryClass` (or class) decides — a requested beast/pet bout credits **without** any strategyEngine change.
- Effect: `arenaRecord.crowdFervor += 2` capped to 100; the rest of `ArenaRecord` (tournamentsHeld, spectacleHigh, …) is preserved; when `arenaRecord` is missing a zeroed base is created. Precedent/scale: graduation glory is 5; this lane chose 2 per beast/pet slay (documented constant `MADCHEN_BEAST_PET_SLAY_GLORY = 2`). Spare, humiliate, and named-rival slays add no glory (all tested), while slay/humiliate tallies count for every class exactly as before.
- Latch: any settled bout consumes `pending` (keeps `requests`, `lastClass`); a replay of the same `boutId` returns the campaign object unchanged (so no double glory and no re-clear). After settlement, the next request credits again on a new bout id (10 → 12 → 14 tested); crowd favour 99 + 2 caps at 100.
- No glory for the Unterkind first blood (no `gloryClass`; asserted crowdFervor stays 10).

### F7 — Persistence tolerance

- `normalizeMadchenArenaRequests(value)` → `{ requests: number≥0, lastClass?, pending? }`; non-objects, negative counts, unknown `lastClass`, non-object `pending`, and missing/invalid pending fields are dropped; a valid pending is rebuilt field by field with `firstBlood === true` and `cycle ≥ 0` defaults. Legacy heirs without `arenaRequests` read `{ requests: 0 }` and `madchenArenaRequestPending → null`. No `saveSystem.ts` normalizer is required for safety because every reader goes through this tolerant reader; the field is optional on `madchen`.

### F8 — Scope notes

- `src/game/arenaCallings.ts` was **not** edited: E4's design text names no seam in the callings systems (no Mädchen references exist there), and adding one would change the calling-offer/trade contract without a spec. It remains byte-identical.
- Not touched: `madchenTraining.ts`, `madchenKeeper.ts`, `spectacleInterventions.ts`, `CombatArena3D.tsx`, `scripts/test-parity-manifest.json`, `strategyEngine.ts`, `combatEngine.ts`, `App.tsx`/`PolityView.tsx`, docs guides. No commit; no peer work reverted.
- `madchenBeastBoutDamageMultiplier` (×1.1 with Beastmastery) is lane A's bout-damage hook; this engine only reads `madchenBeastmasteryUnlocked` for the tier door.

### F9 — Test evidence

- `src/game/madchenArenaRequest.test.ts` — 8 cases, 202 assertions, all pass:
  1. the five opponent tiers open exactly at their thresholds (bloodlust 30 / 50 / 75, Beastmastery, legend 2 / 3)
  2. locked, unknown, non-enrolled and unknown-heir requests are refused without touching the campaign
  3. captives before First Blood resolve the Ludi male Unterkind and stage an unterkind_practice victim
  4. after First Blood the captives rotate Rival Captive then Mädchen Cadet and each request spends its cost
  5. each class spends its own bloodlust cost and a short purse simply drains to zero
  6. a beast or pet slay adds crowd favour and still counts a fatality; spare, humiliate and named rivals do not
  7. pets come from the tamed household roll, else stock; anything includes the Chimeric Arena Horror and every other pool
  8. the persisted request record normalizes, replaces on re-request and clears without losing its count
- `src/game/madchenBloodRites.test.ts` — 11 cases (was 8), 108 assertions (was 79), all pass; appended:
  9. `E4: a pending beast request adds crowd favour on a slay, counts the fatality, and settlement consumes the request latch`
  10. `E4: pet slays credit glory explicitly; spare, humiliation and a named-rival slay do not; the arena cap holds at 100`
  11. `E4: a replayed bout id cannot credit crowd favour twice, and a fresh request credits again on a new bout id`
- Commands: `npm run lint` → exit 0. Focused `tsx --test src/game/madchenArenaRequest.test.ts` → 1 runner / 8 cases pass. `tsx --test src/game/madchenBloodRites.test.ts` → 1 runner / 11 cases pass. Related batch (`madchenArenaRequest`, `madchenBloodRites`, `madchenOperations`, `madchenTraining`, `warProfessionEngine`, `madchenEngine`) → 6/6 runners pass (8 + 11 + 18 + 12 + 14 + 9 cases). Full `npm test` snapshot: **261 of 266 test files pass; 5 fail**, none in this lane's scope (see F10).

### F10 — Full-suite snapshot and parity rows (lead action)

- Full `npm test` (`tsx --test src/game/*.test.ts`) run against the shared, concurrently-edited tree: runner summary **tests 266 · pass 261 · fail 5 · duration ≈83.7 s**, exit 1. Log: `/tmp/w103d-npmtest.log`. All Mädchen and war-profession suites pass in that same run: `madchenArenaRequest` 8, `madchenBloodRites` 11, `madchenOperations` 18, `madchenTraining` 12, `warProfessionEngine` 14, `madchenEngine` 9.
- The 5 failing files are all outside Lane D's files and unchanged by it; each reports **1 failed case**:
  - `assetProvenance.test.ts` (7 cases): "scan covers every manifest found under docs/ and reports no fatal mismatch: asset-provenance did not emit JSON (status=1)".
  - `livingCast.test.ts` (9 cases): "/models/rigged/ancilla_alba_bare_rigged.glb must exist".
  - `skinnedCastAnimation.test.ts` (7 cases): `ENOENT … public/models/rigged/ancilla_alba_bare_rigged.glb`.
  - `verdictClips.test.ts` (10 cases): `ENOENT … public/models/rigged/guenevera_bare_rigged.glb`.
  - `progressionGuide.test.ts` (9 cases): W2-ONBOARD-01 inline assassination-button hint assertion (UI/guide, no madchen code).
  These read as missing rigged GLB fixtures and an unrelated UI guide expectation in the shared tree, not regressions from E4; the lead should confirm against the Wave 103 baseline before attributing them.
- `node scripts/consolidate-tests.mjs --count …` after this lane's edits:
  - **NEW file** `src/game/madchenArenaRequest.test.ts`: `assertCallsRaw` **202**, `assertCallsLexical` **202**, `logicalCaseCount` **8**, `registeredCaseCount` **8**; `caseNames` = the 8 logical names listed in F9 above (the manifest stores the per-case titles, as its blood-rites row shows). Manifest currently has **no row** for this file.
  - **CHANGED file** `src/game/madchenBloodRites.test.ts`: `assertCallsRaw/Lexical` **79 → 108**, `logicalCaseCount` **8 → 11**, `registeredCaseCount` **8 → 11**; keep the existing 8 `caseNames` and append the three `E4: …` names above.
- Do **not** edit the manifest from this lane (lead-only). Baseline (`files 262, registeredCases 2647, logicalCases 2708, assertCallsRaw/Lexical 26059`): add 1 file (+8 registered/logical, +202 raw/lexical) and +3 registered/logical +29 raw/lexical for the changed row.

## Wave-2 task

**W2-MADCHEN-OPPONENT-01 — Put the requested opponent on the sand.**
- *Goal:* wire a "Demand opponent" control (domus Mädchen block) that renders the five `madchenOpponentClassUnlocks` cards (label, blurb, cost, locked reason) and calls `requestMadchenOpponent`; have `launchSpectatorBout` consume `madchenArenaRequestBoutSetup` so a pending request starts the right card: the Unterkind via the existing `victim` path, and captives/beasts/pets/named rivals/chimeric as real opponents; clear the latch on defeat/abandon with `clearMadchenArenaRequest`.
- *Files (lead-owned, outside this lane):* `src/App.tsx` (`launchSpectatorBout`), `src/components/PolityView.tsx` / `MadchenOperationsPanel.tsx` (card), `src/game/combatEngine.ts` (`createCombatEncounter` spectator opponent resolution for the requested name), `src/game/strategyEngine.ts` only if it passes the class explicitly (the pending latch already suffices), plus `madchenArenaRequest.test.ts`/`combatEngine.test.ts` rows.
- *Acceptance:* a request from the card followed by the bout settles through the real `applyCombatOutcome` and lands `crowdFervor +2` for a beast/pet slay, a fatality tally for any slay, and clears `pending`; a defeat/abandon clears `pending` without tally; `npm run lint` and focused `tsx --test` stay green.
- *Out of scope:* pet death/removal from `campaign.pets` on a pet slay; `arenaRivals` reputation on a named-rival slay; new arena categories; 3D staging; guide rewrites (docs follow-up below).
- *Runner-up:* a `saveSystem` normalizer call for `madchen.arenaRequests` — not required for safety today (all readers are tolerant).

Smaller follow-ups: (a) add a `madchenArenaRequest.ts` row and the blood-rites delta to `scripts/test-parity-manifest.json`; (b) document the "Demand opponent" tiers/costs in `docs/gameplay-complete-guide.md` and the `DOCUMENTATION.md` completeness table; (c) consider whether a pet slay should mark the roster pet dead and whether a named-rival slay should feed `arenaRivals`; (d) if the tier-2 "request anything" wording is kept, align the helper name with named_rivals or raise it to tier 3.

## Confidence

- **High** on the engine semantics: every tier is asserted at and beside its boundary (29/30, 49/50, 74/75, Beastmastery 1, legend tier 2 vs 3, doors vector for each state), every cost is asserted at full and clamped purses, rotation and replacement are asserted across requests, and glory is asserted for pending-driven and explicit class paths, spare/humiliate/named-rival negatives, the 100 cap and replay dedupe.
- **High** on persistence tolerance and non-regression of existing behaviour: optional fields only; the new 5th parameter is optional; existing `madchenBloodRites`, `madchenEngine`, `madchenOperations`, `madchenTraining`, `warProfessionEngine` suites pass in the same run.
- **Medium-high** on integration completeness: the engine is pure and fully tested, but no UI calls `requestMadchenOpponent` yet, and only the Unterkind request can be launched through the existing `SpectatorBout.victim` shape — other classes need the lead's combatEngine/launcher wiring. `arenaCallings.ts` was deliberately left untouched. The shared worktree moved under peers while verifying; line numbers are point-in-time and full-suite results can drift with peer edits.
- **Unverified:** end-to-end in-browser "Demand opponent" flow (no UI wiring in scope); damage effects of the ×1.1 beast multiplier in an actual bout; pet/rival side-effects (documented out of scope); refreshed parity manifest (lead-only).
- **Reviewer path:** read `madchenArenaRequest.ts` top-down (types → pools → unlock → normalizer → request → clear → bout setup) beside F9's case names; then check `recordMadchenBloodRiteBout`'s credit-class block and its latch clear against F6; then re-run the two focused files. The full-suite red list in F10 is the only non-green evidence and is attributed outside this lane.
- **What would change the verdict:** a required exporter missing from the public surface, a tier opening one step early or late, glory credited on a non-slay or non-beast/pet opponent, a replay crediting twice, or a settlement that leaves the latch pending.

**Footer:** this lane wrote only `src/game/madchenArenaRequest.ts` (new), `src/game/madchenArenaRequest.test.ts` (new), its edits to `src/game/madchenBloodRites.ts` and `src/game/madchenBloodRites.test.ts`, the additive E4 types in `src/game/types.ts`, and this report. `scripts/test-parity-manifest.json`, `madchenTraining.ts`, `madchenKeeper.ts`, `spectacleInterventions.ts`, `CombatArena3D.tsx`, `arenaCallings.ts`, `strategyEngine.ts`, `combatEngine.ts` and all peer files were read-only for this lane. No commit; no peer work reverted.
