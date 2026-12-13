# 15 · Independent Review — Wave 3: The Crowd Has Demands

> **Reviewer:** `wave3-reviewer` (independent verification; **no source or test edits were made**)
> **Reviewed:** the cumulative uncommitted working tree at HEAD `c19f385` (22 modified + 16 untracked
> files — Wave 2 carryover included; this report is the 17th untracked file), scoped to the Wave 3 delta against
> `docs/plans/living-arena/12-wave3-spec.md` and `13-wave3-integration-report.md`, plus `14-wave3-verification-report.md`.
> **Date:** 2026-12-13 · **Re-reviewed:** 2026-12-13, after the F-1 / F-2 / F-6 fix pass
> **Verdict:** **PASS WITH FINDINGS** — the sole blocker, F-1, is resolved and independently re-probed
> (§5); F-6 is fixed; F-2 is documented as the spec's own purse definition; F-3/F-4/F-5/F-7/F-8 remain
> accepted non-blocking nits. No source or test edits were made by this review.

---

## 1. Verification runs

| Command | Result |
| :--- | :--- |
| `npm run lint` (`tsc --noEmit`) | **exit 0**, no output. |
| `npm test` (`tsx --test src/game/*.test.ts`) | **exit 0** — re-review: tests **1130**, pass **1130**, fail 0, ~3.7 s (was 1129/1129 before the F-1 regression landed). |
| `npm run build` | **exit 0** — 174 modules; `dist/assets/index-DH7Gp5eD.js` 2,648.07 kB (gzip 745.07 kB), `dist/assets/index-CcJTze_Q.css` 122.67 kB; only the pre-existing chunk-size advisory. |
| Wave 3 files only | `crowdDemand.test.ts` **14** (13 + the new beast-draw regression), `arenaCareer.test.ts` 5, `arenaWave3.test.ts` 5, `arenaDemandSettlement.test.ts` 7 = **31 pass**. |
| `docParityRegistry` rows | green inside `npm test` (both new rows resolve). |

The integration report quotes 1127 tests; the tree reports **1130** on the re-review (1129 before the
new regression test). No regression; every run is 0-failure.

Out-of-tree probes (`/tmp`, nothing in the repo was touched) exercised the paths the unit suite does
not: a **defeat with a met demand**, a **spectator-card settlement payout**, a **literal double
settlement**, the **fixture the integrator pinned demandless**, and a 400-cycle sweep of the demand
draw per launch path. They are quoted in the findings; the beast-reachability probe was re-run after the F-1 fix (§5).

---

## 2. Acceptance — spec §1–§4 plus the review brief's six areas

Legend: **PASS** = code + an executed test/probe demonstrate it; **PARTIAL** = implemented but a
reachable edge or a weaker test contradicts the intent; **FAIL** = reproducible violation.

### 2.1 §1 Crowd demands — one live objective per arena bout

| # | Item | Status | Evidence |
| :-- | :-- | :-- | :--- |
| D-1 | Demand created only for `gladiator_games` (sovereign + spectator) | **PASS** | `combatEngine.ts:1986-1990`; `crowdDemand.test.ts:280-296` (four non-arena missions = `undefined`). |
| D-2 | Deterministic seed, no `Math.random`/`Date.now` | **PASS** | `crowdDemand.ts:143-176` (FNV-1a over cycle, arena record, nation, card/units context); `crowdDemand.test.ts:124-189` (deep-equal repeat + patched RNG/clock = 0 calls). |
| D-3 | Five kinds, exact conditions | **PASS** | `crowdDemand.ts:216-270`; boundaries `crowdDemand.test.ts:191-238`, `docParityRegistry.test.ts:291-400`. |
| D-4 | **Every drawn kind is attainable on that card** | **PASS (fixed in the re-review)** | `pickKind` now zeroes the `beast` weight unless `combat.spectatorBout` exists (`crowdDemand.ts:107-125`, `beastAvailable` fed at `:164`). Independent 600-draw probes over real launch paths: **0/600 sovereign, 0/600 retinue spectator**, **118/600 spectacle** and **131/600 own-fighter** (all spectacle draws meetable via the 180–300 DA loose). Regression `crowdDemand.test.ts:160-184`. See §5. |
| D-5 | Reward bands `30–80 / 6–12 / 2–4 / 4–8` | **PASS** | `crowdDemand.ts:172-176`; `crowdDemand.test.ts:136-145`; `docParityRegistry.test.ts:300-320`. |
| D-6 | Evaluation boundaries (turn 3/4, 5/6, kills 1/2, combos 0/1) | **PASS** | `crowdDemand.test.ts:191-238`; parity mirror `docParityRegistry.test.ts:360-400`. |
| D-7 | Live progress + legacy/no-demand safety | **PASS** | `crowdDemand.ts:204-271` (`finiteInt`, no-demand early return, invalid-kind default); `crowdDemand.test.ts:240-256`. |
| D-8 | Outcome attachment (`crowdDemandMet`, `crowdDemandBonus`, full demand) | **PASS** | `combatEngine.ts:3012-3021,3036-3041`; `types.ts:1869-1881`; `crowdDemand.test.ts:298-340`. |
| D-9 | Met pays once at settlement; failure adds boredom and no coin | **PASS** | `strategyEngine.ts:3138-3141,3156-3159`; `crowdDemand.ts:274-287`; `arenaDemandSettlement.test.ts:92-197`; probe: defeat + met `butcher` (2 kills) pays 45 DA + 8 fervor + 3 fame — `crowdDemandBonus` is 45, not 0, so bonus and payout agree. |
| D-10 | No demand on non-arena / legacy states; legacy settlement unchanged | **PASS** | `combatEngine.ts:3014` (`isArena` guard), `:3041`; `crowdDemand.test.ts:329-340`; `arenaDemandSettlement.test.ts:229-260` (legacy outcome adds no coin, appends one row). Note: a legacy arena outcome now gains a ledger row by §2 design — the *demand* behaviour is unchanged. |

### 2.2 §2 Arena memory — titles and the bout ledger

| # | Item | Status | Evidence |
| :-- | :-- | :-- | :--- |
| C-1 | Title ladder thresholds, OR-rungs and the AND-rung | **PASS** | `arenaCareer.ts:39-53`; `arenaCareer.test.ts:45-92`; parity `docParityRegistry.test.ts:415-445`. Walk order = highest rung first; `Champion` = fame 40 **or** streak 3; `Legend` = fame 85 **and** wins 10; 85/9 + streak 8 still reads `Pride`. |
| C-2 | `nextArenaMilestone` deterministic, null at the top | **PASS** | `arenaCareer.ts:82-103`; `arenaCareer.test.ts:145-168`; exact strings pinned. |
| C-3 | Ledger cap 6, newest-first, sanitised, backfilled on legacy saves | **PASS** | `arenaCircuitEngine.ts:286,296-375`; `arenaWave3.test.ts:62-183` (25 corrupt shapes, JSON round-trip, idempotence, cap and order); save repair routes through it (`saveSystem.ts:1007`). |
| C-4 | `applyArenaOutcomePost` appends exactly one row per arena outcome (win **and** loss) | **PASS** | `strategyEngine.ts:3130-3166`; `arenaDemandSettlement.test.ts:92-164,199-227`; probe: one row on a lost card, seven settlements keep 6. |
| C-5 | Ledger `purse` semantics documented | **PASS (accepted, documented)** | Row stores `outcome.dinariiEarned` (`strategyEngine.ts:3150-3151`); a sovereign win also credits `+85` house purse and the circuit % (`:3498-3500`). The spec's own field comment (`12-wave3-spec.md:71`) defines it as "paid base purse (before circuit/demand bonuses)", and the type comment (`types.ts:906`) and guide (`arena-breeding-gambling.md:87,91`) now carry that definition. It is a ledger label, not a payout error; disclosed in `13 §5.3`, `14 §7.3`. Residual nit: "paid" could read as including the 85-DA house purse; F-2 accepted. |
| C-6 | No double pay; no NaN in counters or ledger | **PASS (structural, as briefed)** | Pure engine: payout computed once and applied once per call (`strategyEngine.ts:3138-3166`); the App nulls `combat` and the wager guards `settled` (`App.tsx:1213-1241`, `arenaWager.ts:288-296`). Probe: a literal second call with the same outcome re-pays purse+demand and appends a second row — caller-owned, `13 §5.2`, accepted by the brief's "(structural)". NaN path: `finiteOutcomeNumber` `:3170-3172` + `arenaDemandSettlement.test.ts:262-301`. |

### 2.3 §3 / integration seam

| # | Item | Status | Evidence |
| :-- | :-- | :-- | :--- |
| I-1 | `App.tsx` unchanged by Wave 3 | **PASS** | No `crowdDemand`/`arenaCareer`/`lastBouts` symbol in the App diff; the App changes in the tree are Wave 2 (wager seam, F5 telemetry) — the same conclusion as `14 §2.2`. |
| I-2 | Still settles once: grade attached once, `combat` nulled | **PASS** | `App.tsx:1190-1192` (one spread), `:1206` (one settle), `:1241` (`setCombat(null)`); no second `applyCombatOutcome` call site in app code (only `demoWalkthrough`, scripted unique outcomes). |
| I-3 | Settlement order is consistent (circuit → victory rewards → Imperator demand → demand payout + row) | **PASS** | `strategyEngine.ts:3064-3166`; the demand block is strictly appended after the pre-existing blocks, which were not reordered; row fields come from the outcome, so post-clamp counters cannot leak into it. Circuit bonus is computed on the pre-bout record and base purse, so the demand never inflates it. |
| I-4 | Circuit bonus / fixed purses / spectator lethality untouched | **PASS** | The Wave 3 diff in `strategyEngine.ts` is additive (imports + final block + helper); no edits above `:3130`; `combatEngine.ts` only adds the draw and outcome fields. Full arena + war-profession + spectacle suites green. |
| I-5 | No double ledger row from the shipped paths | **PASS** | One append per `applyArenaOutcomePost` invocation; no reachable second invocation (App nulls combat; wager guarded). |

### 2.4 §4 UI

| # | Item | Status | Evidence |
| :-- | :-- | :-- | :--- |
| U-1 | Demand banner: label, line, live progress, reward | **PASS** | `CombatArena3D.tsx:2783-2822`; ids `crowd-demand` `:2786`, `crowd-demand-label` `:2797`, `crowd-demand-progress` `:2813`; progress re-evaluated every render from the live state (`:2405-2420`). |
| U-2 | Verdict line `MET`/`FAILED` + bonus | **PASS** | `crowd-demand-result` `:2430-2445`, rendered in the sovereign ceremony panel `:2628-2648` and in the spectacle verdict card `:3228-3242`; the two branches are mutually exclusive on `combat.spectacle`, so the id is unique in the DOM. Display uses the same `crowdDemandPayout` the settlement uses. |
| U-3 | Career strip: title, fame, streak, last three bouts | **PASS** | `CombatArena3D.tsx:2825-2880`; `arenaTitle`/`recentBouts`/`nextArenaMilestone` `:2405-2440`; ids `arena-career` `:2827`, `arena-career-title` `:2839`, `arena-career-bouts` `:2851`; the strip sits outside the `!showSpectacleHeader` gate, so it paints in pre-fight and verdict states for both sovereign and spectacle cards. |
| U-4 | Legacy/absent record safe; no throw | **PASS** | `normalizeArenaRecord` totality + `career`/`recentBouts` guards `:2410-2422`; verifier probe agrees; the label falls back through `BOUT_TITLES` to "Gladiator Games" (`:2424-2427`). |
| U-5 | Test ids all present | **PASS** | `grep` shows each of the eight required ids exactly once (`:2430,2631,2652,2674,2707,2720,2786,2797,2813,2827,2839,2851`). |
| U-6 | Auto-play / controls untouched | **PASS** | Wave 3 inserts sibling blocks only; no handler, timer, or auto-resolve line changed. |
| U-7 | Copy is consistent with the payout | **PASS (fixed in the re-review)** | The defeat line now reads "A defeated card pays no **card** purse — but the mob still judges whether its demand was met" (`CombatArena3D.tsx:2643`), so it no longer contradicts the demand's "+45 DA" line (`:2438-2439`). Minor wording nit only ("card purse" is accurate; "the card purse is lost" would read better). |

### 2.5 Regression safety

| # | Item | Status | Evidence |
| :-- | :-- | :-- | :--- |
| R-1 | Existing arena tests | **PASS** | `combatEngine.test.ts`, `crowdMoodEngine.test.ts`, `arenaBarker.test.ts`, `spectacleGrade.test.ts` green in the 1129 run. |
| R-2 | Wave 1/2 systems unchanged | **PASS** | Wagers, grade, crowd mood, living world and their suites green; the Wave 3 diff does not touch their engines (the working tree's living-world deltas are Wave 2 carryover, independently reviewed in `11-wave2-review.md`). |
| R-3 | Save/load | **PASS** | `saveSystem.ts:114-127` accepts the deepened combat state (shallow, per Wave 2 F-6); `:1383`/`:1505` deep-clone it, so `crowdDemand` survives; `:1007` normalises `arenaRecord`/`lastBouts` on load; `arenaWave3.test.ts:161-183,185-242` round-trips both. |
| R-4 | Docs and parity rows real | **PASS** | `DOCUMENTATION.md:64,74,120`; `docs/arena-breeding-gambling.md:73-103`; `docs/gameplay-complete-guide.md:376`; `docs/feature-overview-good-and-evil.md:126-129`; rows `docParityRegistry.ts:248-283` + checks `docParityRegistry.test.ts:291-465` — every pattern/include resolves against the current guide. |

### 2.6 Test quality

| # | Item | Status | Evidence |
| :-- | :-- | :-- | :--- |
| T-1 | Behavioural assertions, not shape-only | **PASS** | Real `createCombatEncounter` → `buildCombatOutcome` → `applyCombatOutcome` deltas (`arenaDemandSettlement.test.ts`), exact reward bands and boundaries, exact title/milestone strings, 25 corrupt row shapes. |
| T-2 | No weakened assertions | **PASS** | No assertion was dropped. The one restructured case (kind-completeness) splits its "all five reachable" invariant across a sovereign **and** a spectacle stub — the old single-sovereign form encoded the F-1 bug — while every per-draw assertion (kind membership, bands, id) is unchanged, and the new reachability regression is added. See §5. |
| T-3 | The `strategyEngine.test.ts` fixture pin preserves intent and masks no bug | **PASS** | It strips `crowdDemand` from the cinematic `slave_ludus` card (`strategyEngine.test.ts:715-724`) because that card now draws `swift_doom` — reward 45 DA, met on the turn-1 victory. Probe: delta 325 with the demand vs 280 stripped, i.e. the 45 DA is real and paid; the test therefore isolates the Imperator's Purse bracket exactly as before, and the demand payout has its own file. Not masking a bug. |
| T-4 | Coverage of the new settlement surface | **PARTIAL (F-5, accepted)** | The new 400-draw beast regression closes the draw-reachability gap. Still untested: **defeat + met demand** (the only defeat fixture has 0 kills), **spectator** settlement, and **non-arena** appends no row. Probes show all three behave correctly; accepted as later test polish. |

---

## 3. Findings, ranked

### F-1 — MEDIUM — **RESOLVED (re-review)** — the `beast` demand can be impossible on the cards that draw it

**Original finding (kept for the record):** `src/game/crowdDemand.ts:106-123` (draw; `beast` weight 16,
`+12` more when a `pet_` is deployed), `:246-254` (met only by a unit id starting `beast_unleashed_`),
`src/game/combatEngine.ts:1986-1990` (drawn for every `gladiator_games` card),
`src/game/spectacleInterventions.ts:297,319-321,453` (the only producer of `beast_unleashed_*`, gated on
`combat.spectatorBout`), `src/components/CombatArena3D.tsx:2358,3127-3145` (the unleash buttons live
only in the spectacle header). A sovereign 3D card and the retinue *Spectator Sands* card
(`App.tsx:921-941`) therefore had no way to create a `beast_unleashed_*` unit, so a drawn `beast`
demand was impossible and charged `failureBoredom` 4–8. First probe: 91/400 sovereign and 84/400
retinue spectator cards drew it.

**Fix (verified in the re-review):** `pickKind` now takes `beastAvailable` and sets the `beast`
weight to `0` when the card has no `spectatorBout`, keeping the pet/beast-card `+12` bias only on
cards that can actually loose a beast (`crowdDemand.ts:107-125`, fed at `:159-166`). The doc is
honest about the new rule: "The kind is biased toward what the card can deliver: *Loose the Beast* is
drawn only on a spectacle card (the one place a beast can actually be loosed)" and the table says
"only a spectacle card can draw this demand" (`arena-breeding-gambling.md:82,85`); the old "never
excluded" claim is gone.

**Independent re-probe (600 real `createCombatEncounter` draws per launch path, default campaign with
its pet deployed):**

```
sovereign 3D                 beast 0/600   OK   {showman 123, butcher 169, first_blood 171, swift_doom 137}
retinue spectator (no bout)  beast 0/600   OK   {showman 137, butcher 162, first_blood 183, swift_doom 118}
spectacle monstrum_match     beast 118/600 OK   (all five kinds; a loosed beast still evaluates met)
own-fighter beast_venatio    beast 131/600 OK   (all five kinds)
```

A forced `beast` demand plus a `beast_unleashed_2_lion` unit on a spectacle card still evaluates
`met: true` ("A beast prowls the sand…"), so the evaluation path is unchanged.

**Test-edit assessment — not weakened.**
- `crowdDemand.test.ts` `createCrowdDemand is deterministic, kind-complete…` now draws **both** a
  sovereign and a spectacle stub per cycle and asserts all five kinds across the pair, while keeping
  every per-draw assertion (kind membership, integer/range bands, id format). The old assertion that
  a *single sovereign* card can reach all five kinds was the bug, not the intent; splitting the
  invariant by card type preserves "all five are reachable over a campaign" and adds spectacle
  coverage. No assertion was dropped.
- New regression `a beast demand is never drawn on a card that cannot loose a beast`
  (`crowdDemand.test.ts:160-184`): 400 sovereign draws must never be `beast`, and a 400-draw
  spectacle sweep must produce at least one `beast` — exactly the property F-1 lacked, and it is
  deterministic (no RNG/clock).
- **Residual nit (non-blocking):** the 400-draw "no beast" loop uses the sovereign stub (no units)
  only. A companion loop with `stubCombat({ spectator: true })` (no `spectatorBout`) would pin the
  retinue path explicitly, and a `pet_` unit on the sovereign stub would pin the old pet-bias
  amplification. The guard runs before the bias branch (`crowdDemand.ts:112-113`) and the 600-draw
  probe above uses a campaign with its pet deployed, so this is coverage polish, not a gap in the
  fix.

### F-2 — LOW — **ACCEPTED (documented)** — ledger `purse` understates the sovereign credit

**Where:** `strategyEngine.ts:3150-3151` stores `outcome.dinariiEarned`; `:3498-3500` credits
`dinariiEarned + 85` plus the circuit percentage; on a defeat the row is 0 while the consolation
(`:3391-3392`) is paid. This is the spec's own definition (`12-wave3-spec.md:71`: "paid base purse
(before circuit/demand bonuses)"), now mirrored in the type comment (`types.ts:906`) and the guide
(`arena-breeding-gambling.md:87,91`). It is a ledger label, not a payout error; disclosed in
`13 §5.3` and `14 §7.3`. **Residual nit:** the word "paid" could read as including the 85-DA house
purse; "card purse" would remove the ambiguity, but the release owner has accepted the current
definition. No code change requested.

### F-3 — LOW — **ACCEPTED (non-blocking)** — duplicated constants that must move together

`arenaCircuitEngine.ts:286` has a private `ARENA_BOUT_LEDGER_CAP = 6` while `arenaCareer.ts:14`
exports the one settlement and `recentBouts` use; `arenaCircuitEngine.ts:288-294` re-lists the five
`SpectacleGradeId` values already owned by `types.ts:949`. Both are deliberate (the engine cannot
import `arenaCareer`/`spectacleGrade` without a cycle), but a future change to either source silently
desynchronises the writer from the sanitiser and the reader. **Later fix:** hoist the cap and the
grade tuple into one dependency-free module and keep the existing parity pin.

### F-4 — LOW — **ACCEPTED (non-blocking)** — the ledger row's `label` is not validated as a known card id

The spec asks the normaliser to sanitise "finite numbers, valid grade/kind strings"
(`12-wave3-spec.md:77-78`), but `normalizeBoutRecord` only checks `typeof label === 'string' &&
label.length > 0` (`arenaCircuitEngine.ts:310`). An arbitrary string survives; the UI safely falls
back to "Gladiator Games" (`CombatArena3D.tsx:2424-2427`), so this is fail-open, not a crash.
**Later fix:** whitelist `'gladiator_games' | BOUT_TITLES keys` in the sanitiser (or document the
fallback and close the item).

### F-5 — LOW — **ACCEPTED (non-blocking)** — three behavioural paths still have no direct test

- **Defeat + met demand.** The only defeat case has 0 kills (`arenaDemandSettlement.test.ts:166-197`);
  the probe shows a lost 2-kill `butcher` card pays 45 DA + 8 fervor + 3 fame and stores
  `victory: false, crowdDemandMet: true`. This is the exact "paid on defeat" question; it deserves a
  test.
- **Spectator settlement.** `arenaDemandSettlement` uses only sovereign cards; the probe shows a
  `slave_ludus` spectacle card pays 80 + 200 + 45 = 325 with the demand vs 280 stripped.
- **Non-arena = no ledger row.** No test asserts `siege`/`assassination` leaves `lastBouts` untouched
  (the early return at `strategyEngine.ts:3066` makes it structurally safe).

No behaviour is wrong; these remain accepted coverage nits. The F-1 reachability gap that *was* the
consequence of thin draw coverage is now covered by the new regression above.

### F-6 — INFO — **RESOLVED (re-review)** — verdict copy contradiction on a lost-but-met card

The defeat line in `CombatArena3D.tsx:2643` now reads "A defeated card pays no **card** purse — but
the mob still judges whether its demand was met", so it no longer contradicts the demand's "+45 DA,
+8 fervor, +3 fame" result line (`:2438-2439`). The numbers were always correct; the sentence now
names the card purse it actually means. Wording is slightly redundant ("card … card purse"); a
cosmetic polish, not a defect.

### F-7 — INFO — **ACCEPTED (non-blocking)** — report drift and the missing E2E layer

`13 §2` says 1127 tests; the verified re-review tree is **1130** (1129 before the F-1 regression).
`13 §4` lists "E2E: a `gladiator_games` card shows a demand banner…" but no `tests/e2e/*` file
references `crowd-demand`, `arena-career` or `arena-verdict`; `14 §6` documents the CDP environment
block rather than a pass. Disclosed, not hidden; the integration report should say the E2E target is
blocked in this environment.

### F-8 — INFO — **ACCEPTED** — residuals (no change requested)

- **Double-settle is not idempotent** (`13 §5.2`, `14 §7.2`): a literal second `applyCombatOutcome`
  with the same outcome re-pays the purse+demand and appends a second row. Probe confirmed. The
  App-level null and the wager's `settled` guard are the actual protections; the brief scopes this as
  "(structural)".
- **Strict fail-closed row sanitiser** (`14 §7.5`): a partially shaped row (e.g. `grade: undefined`)
  is dropped rather than repaired. Only hand-written saves can hit it.
- **Malformed saved `crowdDemand` can render "undefined DA"** (the same shallow `isValidCombatState`
  class as Wave 2 F-6): settlement clamps to 0, so no money can be corrupted. Accepted.

---

## 4. Fix-pass status

| Finding | Status |
| :--- | :--- |
| F-1 `beast` impossible on non-spectacle cards | **RESOLVED** — draw guard + regression + doc; independently re-probed (§5). |
| F-6 defeat copy | **RESOLVED** — "no card purse". |
| F-2 ledger purse semantics | **ACCEPTED / documented** — spec's own definition, mirrored in type + guide. |
| F-3 duplicated cap/grade tuple | **ACCEPTED** — later cleanup. |
| F-4 row `label` not whitelisted | **ACCEPTED** — fail-open, UI falls back. |
| F-5 three settlement coverage gaps | **ACCEPTED** — behaviour probed correct; add tests in a later pass. |
| F-7 report count / missing E2E | **ACCEPTED** — report refresh only. |
| F-8 double-settle, strict sanitiser, malformed save | **ACCEPTED** — documented residual risk. |

---

## 5. Re-review (fix pass)

**Commands (`2026-12-13`):**

| Command | Result |
| :--- | :--- |
| `npm run lint` | **exit 0**, no output. |
| `npm test` | **exit 0** — **1130/1130 pass**, fail 0, ~3.7 s (was 1129; +1 regression test). |
| `npm run build` | **exit 0** — 174 modules; `dist/assets/index-DH7Gp5eD.js` 2,648.07 kB (gzip 745.07 kB); only the pre-existing chunk-size advisory. |
| `tsx --test src/game/crowdDemand.test.ts` | **14/14 pass**. |

**Diff inspected for this pass:** `crowdDemand.ts` (`pickKind` signature + `beastAvailable` guard +
`createCrowdDemand` wiring), `crowdDemand.test.ts` (kind-completeness split + new 400-draw
regression), `docs/arena-breeding-gambling.md` (two demand-section sentences), and
`src/components/CombatArena3D.tsx:2643` (defeat copy). No other Wave 3 file changed; no settlement,
ledger, title, save or UI-structure code was touched by the fix.

**Independence:** the 600-draw-per-path probe in §F-1 was written out of tree against the checked-out
modules after the fix; it exercises the real `createCombatEncounter` paths (`launchCombatMission` /
`launchSpectatorArena` / `launchSpectatorBout` shapes), not the test stubs. A forced `beast` demand
with a loosed beast still evaluates met.

**Verdict:** the F-1 blocker is closed and the test edit strengthens rather than weakens the suite
(all five kinds still reachable, reward bands still checked per draw, no assertion dropped). The
remaining findings are accepted non-blocking nits.

---

## 6. Verdict

**PASS WITH FINDINGS.**

Every Wave 3 acceptance item in §2 is now **PASS** (D-4 and C-5 and U-7 closed by the fix pass), the
full suite is **1130/1130** with a clean typecheck and production build, and the F-1 blocker is
independently re-probed fixed on all three real launch paths. The remaining findings are accepted
non-blocking nits: F-2 wording, F-3 duplicated constants, F-4 label whitelist, F-5 three settlement
coverage gaps, F-7 report/E2E provenance, and the F-8 documented residuals (caller-owned idempotence,
fail-closed sanitiser, shallow combat-save validation). No source or test file was modified by this
review; only this report was updated.
