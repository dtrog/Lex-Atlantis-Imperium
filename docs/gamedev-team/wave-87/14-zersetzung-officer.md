# Wave 87 — Zersetzunger Review

**Seat 14 of 18 · Wave 87 · review-only.** One question: can a covert operator run a real, legible subversion loop — do rival schemes count, is feedback legible, is credit gated, is the fantasy of the hidden hand satisfying? Scope: Zersetzung operations only — not mass propaganda (15), the vice economy (12), or the psychiatrist (18).

## Verdict

**Conditional pass (B−) — the loop is real and now orderable, but its credit is still farmable off the dead.**

Wave 81's standing orders finally let the sovereign point the Zersetzer at a named faction with a named technique: `directOperative` validates the order, the per-operative readiness line quotes the ordered price and target, and a gone target idles without charging (`operativeEngine.ts:161-203, 233-250`; `civicRolesEngine.ts:581-628`). Rival-faction Zersetzung pays one Operations point, pinned by `rivalSchemes.test.ts` and a save backfill. Four surfaces (Council rival menu, Polity person menus, Operative Cadre, World Whisper) share one engine; the Whisper shows a measured, clamp-true before→after preview.

What keeps it short of an honest hidden hand: a **disenfranchised rival is still a legal target** in the engine, in CouncilView and in `whisperOffer`, and every such strike still adds `schemesExecuted` — so the Operations gate can be padded at 45 DA a click (Z87-01, the one P1). The Wave 81 headline `Zersetzer next strike` is computed without the operative, so it contradicts the standing order (Z87-02); a successful Polity strike is still silent and the 40-row ledger has no renderer (Z87-03); ten of eleven rival techniques still collapse to the same −9 (Z87-04).

- **Does a rival scheme count?** Yes for a rival-faction `applyZersetzung` — `schemesExecuted` and `rivalSchemesExecuted` each rise by 1 (`propagandaEngine.ts:427-440`), five tests pin it, and legacy saves backfill exactly once. Rival-targeted propaganda and leveraged scandals still add nothing.
- **Is feedback legible?** Mixed. The Whisper preview is the gold standard; Council prints the outcome message; the Cadre now states price and target. Polity still toasts only failure, the ledger is unrendered, and the top-line preview lies after an order.
- **Is credit gated?** The gate reads `schemesExecuted` (`polityEngine.ts:1373-1381`, thresholds 1–3). It can be farmed on a fallen faction (Z87-01), and credit depends on the entry point (Z87-05).
- **Is the fantasy satisfying?** At its best, yes: a named target, a chosen method, a price, a measured delta, a stamped deed. At its worst it is a 45 DA `Simple Sabotage` counter.

## Evidence inspected

- Repo: `/Users/damientrog/antigravity/Lex-Atlantis-Imperium`, HEAD `ba28d8e` from `git log --oneline -20`; `git status --short` showed a dirty shared tree. The Wave 87 folder was initially empty; other seats' reports have since appeared. Source mtimes 20:11–21:41, earlier than this review. No source changed during the review.
- Docs: `docs/zersetzung-and-propaganda.md` (311 lines) — `:42-56` psyche and Operations count, `:76-77` office/stage gates, `:131` the Wave 81 standing-order paragraph; `docs/gamedev-team/wave-19/14-zersetzung-officer.md` (151 lines; Z-01..Z-10, S-01..S-03 used as baseline); `docs/gamedev-team/LEARNINGS.md` tail; `docs/gamedev-team/README.md` seat 14; `docs/gamedev-team/REPORT_TEMPLATE.md`.
- `src/game/propagandaEngine.ts` (480 lines): `ZERSETZUNG_TECHNIQUES` `:57-69`; `PSYCHE_HIT` `:72-84`; `spreadPropaganda` `:189-284` (rival branch `:229-244`); `applyZersetzung` `:287-445` — gate `:293`, rival branch `:312-323` (`drop` `:316`), record `:407-421`, Operations credit `:427-440`; `ZERSETZUNG_LOG_LIMIT = 40` `:25`.
- `src/game/operativeEngine.ts` (370 lines): Zersetzer archetype `:33` (260 DA); `spawnOperative` `:57-88`; `zersetzerTechniqueId` `:135`, `zersetzerTarget` `:141-148`, target options `:150-155`; `directOperative` `:161-203`; Zersetzer branch `:233-250`; `stepOperatives` `:360-369` (`missionsRun: op.missionsRun + 1` `:367`).
- `src/game/civicRolesEngine.ts:534-630` — `describeOperativeReadiness`; Zersetzer branch `:581-628`; `activeCount` `:618`.
- `src/game/worldRites.ts:700-710` (`findRival`), `:386-421` (`measureWhisperApplied`), `:731-822` `whisperOffer` (technique hard-wired `:763`, `RUMOR_SEEDING_ID` `:217`, measured preview `:781-812`).
- `src/game/saveSystem.ts:574-599` legacy `rivalSchemesExecuted` backfill; `src/game/polityEngine.ts:1373-1381` Operations sum/reason, `minMissions: 3` at `:415` and `:489`.
- `src/game/strategyEngine.ts:2938-3038` `leverageRivalScandal` (no `schemesExecuted` write); `grep schemesExecuted` shows writes only at `:651`, `:866`, `:1364`, plus `propagandaEngine.ts:436`.
- `src/components/CouncilView.tsx:1071-1138` rival block; all four factions rendered `:1104-1113`; status pill elsewhere `:1264`.
- `src/components/PolityView.tsx:2472-2639` Cadre; preview `:2523-2534`; per-op selects `:2560-2621`; person menus `:3202-3220`, `:4715-4734`, `:5098-5115`; gate booleans `:910-911`.
- `src/App.tsx:3394-3403` Polity handler (toast only on failure); `:4682-4691` Council handler (returns message); `:1567-1580` Whisper handler (toasts both ways).
- Tests read, not executed: `src/game/rivalSchemes.test.ts` (143 lines, 5 tests); `src/game/operativeDirective.test.ts` (179 lines, 7 tests; gone-target idle `:88-119`); `src/game/civicRolesEngine.test.ts:180-210`; `src/game/operativeEngine.test.ts:496` (attempt counted as a mission).
- Greps run: `grep -rn zersetzungRecords src` → 0 hits in `src/components` + `src/App.tsx` (`wc -l` → 0); `grep -rn schemesExecuted src/components src/App.tsx` → 1 hit (`ImperiumWorld3DView.tsx:1172` only); `grep -n disenfranchised src/components/CouncilView.tsx` → only `:1264`, not the Zersetzung block; `grep -n "applyZersetzung(" src` → callers `App.tsx:1569,3397,4684`, `operativeEngine.ts:247`, `worldRites.ts:404`, `demoWalkthrough.ts:1348`.
- Commands actually run: `git log --oneline -20`, `git status --short`, `grep`, `sed`, `wc`, `ls`. **No** `npm test`, `npm run lint`, build, E2E, browser, or engine invocation. Arithmetic below is hand-computed from the tables.

### The loop, surface by surface

- **Operative Cadre — Zersetzer (autonomous, the standing-order surface).** Spawn at `hegemon` for 260 DA (`PolityView.tsx:2487-2520`; `operativeEngine.ts:33`); one rival `applyZersetzung` per cycle at the operative's set technique (`operativeEngine.ts:233-250`), target and technique chosen from `PolityView.tsx:2560-2621`. Readiness quotes price, target and technique; `lastResult` closes the loop.
- **CouncilView — rival Zersetzung (manual).** Pick one of all four factions, pick a technique that prints its DA cost, Apply, read the inline notice (`CouncilView.tsx:1071-1138`). Gated by `canPerformStageGatedAction` (`:1071-1078`); no effect preview, no dead-faction filter (Z87-01).
- **PolityView — person Zersetzung (manual).** Eleven buttons for the selected citizen, heir or slave (`PolityView.tsx:3202-3220`, `:4715-4734`, `:5098-5115`), gated by `canSeeZersetzung = selectedAgent && canApplyZersetzung` (`:910-911`). Cost appears only in the title; success is silent (Z87-03).
- **World Whisper (the city verb).** One rival legation, `rumor_seeding` fixed at 60 DA, measured before→after preview, confirm (`worldRites.ts:731-822`; `WorldRitesPanel.tsx:496-522`). The fullest feedback in the loop; the one dominated price (Z87-08).
- **Durable trail.** Every strike appends a `zersetzungRecords` row (newest first, cap 40, `propagandaEngine.ts:25`) and a `'zersetzung'` deed; rival strikes also raise `schemesExecuted` / `rivalSchemesExecuted` (`:427-440`). No player surface reads the records array (0 hits in `src/components` + `src/App.tsx`; only engine, save and test code read it).

### Gates and requirements

- Office: `zersetzung` requires `custos_umbrae` and also admits the additional office `speculator` (`actionGating.ts:65,90`); `canPerformAction` is the only office/authority gate the engine runs (`propagandaEngine.ts:293`).
- Stage: the UI calls `canPerformStageGatedAction` (`actionGating.ts:143`); `progressionGuide.ts:295-304` places the feature at `hegemon`. The engine itself does not re-check the stage (Z87-09, carried from Wave 19; no live bypass found, all four callers are behind the gate).
- Operations: `polityEngine.ts:1373-1381` sums `schemesExecuted` among the Operations counters; a Zersetzung office requires 1–3 (`:415`, `:489`); `minMissions: 3` also gates the torturer.
- Money: spawn 260 DA (`operativeEngine.ts:33`), then the chosen technique's price each cycle; dinarii is checked before every strike (`propagandaEngine.ts:296-302`).

### Prior-wave ledger — Wave 19 finding to Wave 87 status

| Wave 19 | Status now | Evidence |
| :--- | :--- | :--- |
| Z-01 silent drain after all rivals disenfranchised | **fixed** (Wave 22): `zersetzerTarget` filters and `runOperative` returns idle before calling the engine | `operativeEngine.ts:141-148, 237-250`; `civicRolesEngine.test.ts:180-210` |
| Z-02 skill/loyalty decorative; pebble default | **partly fixed**: technique is orderable (Wave 81); loyalty/effectiveness still unused; default stays Pebble Counters | `operativeEngine.ts:135-138, 233-250` |
| Z-03 silent Polity success; ledger invisible | **open** | Z87-03 above |
| Z-04 ten of eleven rival techniques dominated | **open** | Z87-04 above |
| Z-05 click-blind menus | **open** for Polity (name only, description tooltip); Council shows cost and name | `PolityView.tsx:3202-3220`; `CouncilView.tsx:1098-1117` |
| Z-06 Whisper is the fixed dominated technique (60 vs 45) | **open** | Z87-08 above |
| Z-07 "Missions" counts attempts; card hides cost | **partly fixed**: cost/target/technique now visible; attempts still counted | `operativeEngine.ts:360-369`; S87-02 |
| Z-08 gate credit inconsistent across rival subversion | **open** | Z87-05 above |
| Z-09 stage gate only in the UI; engine lacks the check | **open** (no live UI exploit found; all callers gate) | `propagandaEngine.ts:293`; `actionGating.ts:143-154` |
| Z-10 no per-cycle cap | **open** (four rivals now; 1,080 DA) | Z87-06 above |
| S-01, S-02, S-03 strengths | **hold** | S87-03, S87-04, S87-05 |

### Test coverage map (read, not executed)

- `rivalSchemes.test.ts` — five tests: a rival strike credits both counters; two strikes satisfy a two-Operations office; non-rival and refused strikes do not count; legacy backfill is once-only; clean saves unaffected. No test targets an already-disenfranchised rival — the Z87-01 hole.
- `operativeDirective.test.ts` — seven tests: legacy undirected strike, named target + technique obeyed with the right price, gone target idles with no charge or ledger row, directive validation, clearing restores the default, target options only active, the Cadre picker wiring. Only coverage of the standing orders.
- `civicRolesEngine.test.ts:180-210` — readiness states: all disenfranchised, needs 65 DA, funded target name, agreement with `stepOperatives`.
- `operativeEngine.test.ts:496` — pins "the operative still counts the attempted mission".
- No browser-level Zersetzung test: `grep -il zersetzung tests/e2e` matches only `chancery-veil.mjs` (a comment).

### Repro arithmetic (hand-computed, not executed)

- Starting rival influence: 78 (`data.ts:708`), 70 (`:729`), 64 (`:750`), 68 (`:771`).
- `simple_sabotage` 45 DA, −9 → disenfranchise at ≤20: 7 + 6 + 5 + 6 = 24 strikes = 1,080 DA for all four (810 DA on the old three-faction board).
- `character_assassination` 90 DA, −15 → 4 + 4 + 3 + 4 = 15 strikes = 1,350 DA; 6.00 DA per influence point vs 5.00 for Simple Sabotage.
- Dead-rival strike after Z87-01: 15 → 6, `disenfranchised` already true; still `ok:true`, `schemesExecuted +1` for 45 DA — repeatable without a state change.
- `pebble_counters` 65 DA → 7.22 DA per point; `intimidation` 50 → 5.56; only `character_assassination` changes the amount.
- Zersetzer upkeep: 260 DA spawn, then the ordered technique's price per cycle; an order overrides the 65 DA default (`zersetzerTechniqueId`, `operativeEngine.ts:135-138`).

### Scorecard for the seat's four questions

| Question | Answer | Grade | Evidence |
| :--- | :--- | :---: | :--- |
| Do rival schemes count? | Yes for rival-faction `applyZersetzung`; not for rival propaganda or leveraged scandals | B− | Z87-05, S87-03 |
| Is feedback legible? | Whisper yes; Council message; Cadre price/target; Polity success silent; ledger unrendered; aggregate preview stale | C+ | Z87-02, Z87-03, S87-04 |
| Is credit gated? | Office + Operations, but farmable on a dead rival and entry-point dependent | C | Z87-01, Z87-05 |
| Is the hidden-hand fantasy satisfying? | Best case yes — named target, chosen method, price, measured delta; average case a 45 DA counter | B− | Z87-04, Z87-06, S87-02 |

## Findings

Severity: P1 = primary-loop break or exploit; P2 = real, recoverable or legibility. `S-` rows are strengths that must not regress.

| ID | Sev | Evidence (`file:line` or exact copy) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| Z87-01 | P1 | `propagandaEngine.ts:312-323` accepts any `rivalFactions.find` hit and `:427-440` credits every `targetKind === 'rival_faction'`; `CouncilView.tsx:1104-1113` lists all four factions with no Disenfranchised marker and no disabled Apply; `worldRites.ts:700-710` `findRival` also does not filter; contrast the operative guard at `operativeEngine.ts:141-148`. | **Dead rivals still take strikes and still mint Operations credit.** Start at 78 influence → 7 × `simple_sabotage` (45 DA, −9) → 15 → `disenfranchised: true`; one more strike returns `ok:true`, "… (-9 influence)", `schemesExecuted +1`, `rivalSchemesExecuted +1` (repeatable). The Operations gate counts that counter (`polityEngine.ts:1373-1381`; thresholds 1–3 at `:415`, `:489`), so null strikes satisfy it. | Reject `faction.disenfranchised` in the rival branch before charging; filter or label dead options in CouncilView; return no offer from `whisperOffer`; add the tests in the Wave-2 task. |
| Z87-02 | P2 | `PolityView.tsx:2523-2534` calls `describeOperativeReadiness(campaign, 'zersetzung')` with no operative; `civicRolesEngine.ts:581-628` then uses the default Pebble Counters 65 DA and `firstRivalFaction`; `operativeDirective.test.ts:68-69` only asserts readiness when the op is passed. | **"Zersetzer next strike" ignores the standing order.** Set target = second faction, technique = `character_assassination` (90 DA): the per-op card reads 90 DA/cycle · Character Assassination, while the headline above it still reads "65 DA/cycle · Pebble Counters → first leader". With two Zersetzers it is one arbitrary default. | Build the line per ordered op via `describeOperativeReadiness(campaign, 'zersetzung', op)`, or drop the aggregate line while `operatives.length > 0`; pin it in a source test. |
| Z87-03 | P2 | `App.tsx:3394-3403` calls `showToast` only `if (!res.ok)` and returns `void`; the Council path returns `res.message` (`App.tsx:4682-4691`) and prints it (`CouncilView.tsx:1121-1131`); `propagandaEngine.ts:407-421` writes `zersetzungRecords` (cap 40) but `grep -rn zersetzungRecords src` has 0 hits in `src/components` + `src/App.tsx`; the Whisper toasts both outcomes (`App.tsx:1570-1577`). | **Successful Polity strikes are unacknowledged and the 40-row case file is invisible.** After a citizen/heir/slave strike DA silently drops; only the failure branch produces a toast. No screen shows the durable log, so a hidden-hand player cannot read back who they broke. | Toast the success `res.message` in the Polity handler; render the last 3–5 `zersetzungRecords` in the Cadre, dossier or Codex (no new dashboard). |
| Z87-04 | P2 | `propagandaEngine.ts:316` — `drop = technique.id === 'character_assassination' ? 15 : 9`; costs at `:57-69` run 45–95 DA. | **Ten of eleven rival techniques are still dominated.** Every rival strike other than Character Assassination does exactly −9 influence, +3 Shadow and +1 scheme; `simple_sabotage` (45 DA) is the cheapest at −9, `character_assassination` (90 DA) the only −15. `intimidation` 50, `dead_bird` 55, `rumor_seeding` 60, `pebble_counters` 65 … buy nothing extra. The new Wave 81 technique select therefore offers one rational pick. | Give rival strikes technique-specific outcomes (scandal severity, ally loss, extra Shadow, etc.), as person targets already do through `PSYCHE_HIT` (`:72-84`); or price every non-assassination technique at the same DA. |
| Z87-05 | P2 | `propagandaEngine.ts:229-244` rival branch returns without any `schemesExecuted` write; `strategyEngine.ts:2938-3038` `leverageRivalScandal` never touches `stats`; only `:651`, `:866` (Shadow/sleeper) and `propagandaEngine.ts:436` add it. | **"Do rival schemes count?" is entry-point dependent.** Rival-faction Zersetzung counts; rival-targeted `spreadPropaganda` and `leverageRivalScandal` (blackmail, exposure, or imprisonment −18 to −40 influence) do not. The same resource-depleting act misses the Operations gate depending on the menu. | Either count rival-targeted propaganda and leveraged scandals in `schemesExecuted`, or rename the gate meter to "Covert actions" and state its scope. |
| Z87-06 | P2 | `propagandaEngine.ts:287-445` has no cycle guard (no `campaign.cycle` read in the function); the only limiter is DA; initial influence 78/70/64/68 (`data.ts:708,729,750,771`). | **No per-cycle cap on rival Zersetzung.** Hand arithmetic: `simple_sabotage` 45 DA × (7+6+5+6 = 24) strikes = 1,080 DA clears all four starting rival factions in one turn; one rich hegemon can empty the rival board. | One rival strike per cycle (mirror the office-practice lock), or escalating cost for repeat strikes on the same faction in one cycle. |
| Z87-07 | P2 | `operativeEngine.ts:360-369` — `updated.push({ ...op, missionsRun: op.missionsRun + 1, lastResult: result.note })` for every op; the Zersetzer branch returns an idle note at `:238-250`; the test pins "the operative still counts the attempted mission" (`operativeEngine.test.ts:496`). | **"Missions" counts idle or refused cycles.** A Zersetzer whose ordered faction is gone still gains one Mission every cycle at no cost; "Missions 12" reads as work done when no strike happened. | Label the field "Cycles" / "Attempts", or increment only on a paid strike; keep the existing intent test explicit. |
| Z87-08 | P2 | `worldRites.ts:763` hard-codes `RUMOR_SEEDING_ID` after charging `technique.costDinarii` (60 DA); `propagandaEngine.ts:59,69` has `rumor_seeding` 60 DA and `simple_sabotage` 45 DA for the same −9. | **The world Whisper still overpays for the same −9.** It is the only world-city Zersetzung verb and exposes 1 of 11 techniques at 60 DA where Council offers −9 for 45 DA. | Let the Whisper pick a technique (or at least the cheapest equivalent), or drop its price to 45 DA; state the fixed rite in the copy. |
| S87-01 | strong | `operativeEngine.ts:238-250` (no charge when no active target); `civicRolesEngine.ts:603-618` (`Needs 65 DA`, `All factions disenfranchised`); `civicRolesEngine.test.ts:180-210`. | The Wave 22 end-state guards hold: a refused or empty target spends no DA, no Shadow and no ledger row, and the readiness line says why. | Keep; extend the same guard in Z87-01. |
| S87-02 | strong | `operativeEngine.ts:161-203`; `operativeDirective.test.ts:53-119` (ordered strike, gone-target idle); `PolityView.tsx:2560-2621` (target and technique selects). | The Wave 81 standing order is validated, obeyed with the correct price and target, and clearing it restores the autonomous default. | Keep; fix only the stale aggregate preview (Z87-02). |
| S87-03 | strong | `propagandaEngine.ts:427-440`; `rivalSchemes.test.ts:43-90`; `saveSystem.ts:574-599`. | Rival-faction Zersetzung is a real Operations credit with a durable subset marker and a once-only legacy backfill; refused and non-rival strikes do not count. | Keep. |
| S87-04 | strong | `worldRites.ts:386-421, 781-812`; `WorldRitesPanel.tsx:496-522`. | The Whisper preview is the clearest feedback in the whole loop: it runs the real pure engine, shows clamp-true before→after numbers, and requires a confirm. | Keep as the template for Council outcome preview. |
| S87-05 | strong | `propagandaEngine.ts:72-84, 325-405`. | Person targets remain the differentiated half: 11 technique-specific `PSYCHE_HIT` values, heir and agent collapse into a single asylum record, and no further targeting is possible after commitment. | Keep. |

### What a satisfying hidden hand needs next

- A **named, priced method** for a **named target** every time — the Whisper already does this; Council should carry its delta preview.
- A **receipt**: the durable record the player can read back after the number fades — `zersetzungRecords` is written and never shown.
- **Counter-play or consequence** beyond the flat +3 Shadow — a detected scheme should cost the hidden hand a lead, a scandal trace or a burned contact.
- **A choice that matters**: ten of eleven rival techniques must not read as the same lie at different prices.
- **Credit that means something**: the Operations gate should count a real strike, not a dead-rival farm.
- **A face for the hand**: the Zersetzer's Loyalty and Skill are printed on the card (`PolityView.tsx:2561`) but never enter the strike; the operator has a name, a face and no agency of their own yet.

## Wave-2 task

### W2-ZERSETZUNG-02 — Dead rivals refuse the knife: close the Operations-credit farm

- **Goal:** once a rival faction is `disenfranchised`, no Zersetzung or Whisper call may target it and no strike may add `schemesExecuted` or `rivalSchemesExecuted`; active targets and the existing operative guard are unchanged.
- **Files:** `src/game/propagandaEngine.ts`; `src/game/worldRites.ts`; `src/components/CouncilView.tsx`; `src/game/rivalSchemes.test.ts`; `docs/zersetzung-and-propaganda.md`.
- **Acceptance:**
  1. In `applyZersetzung`, after the faction lookup, an already-disenfranchised faction returns `{ ok: false, state: campaign }` before any DA, Shadow or ledger write; an active faction at 25 influence still moves to 16.
  2. New test in `rivalSchemes.test.ts`: set `rivalFactions[0].influence = 15, disenfranchised = true`; snapshot; call `applyZersetzung(state, f.id, 'rival_faction', 'simple_sabotage')`; assert `ok === false`, deep-equal state, `stats.schemesExecuted` unchanged, `zersetungRecords.length` unchanged. Then assert the same call on a 25-influence active faction returns `ok:true` and 16.
  3. `whisperOffer(deadCampaign, deadId)` is not a ready offer (no before→after preview; status `no_rival` or a new `disenfranchised` state), and the `CouncilView.tsx:1104-1113` option list filters `!f.disenfranchised` (source-pin in the same test).
  4. `./node_modules/.bin/tsx --test src/game/rivalSchemes.test.ts src/game/operativeDirective.test.ts src/game/civicRolesEngine.test.ts` passes with the new tests and no changed expectation; `npm run lint` passes.
  5. `docs/zersetzung-and-propaganda.md:56` gains one sentence: "A disenfranchised rival cannot be targeted."
- **Out of scope:** technique balance (Z87-04), Whisper price (Z87-08), per-cycle cap (Z87-06), the next-strike preview fix (Z87-02), the unrendered ledger (Z87-03), stage-gate hardening, any new 3D or UI surface.
- **Runner-up:** W2-ZERSETZUNG-03 — after a standing order is set, replace the aggregate `zersetzung-next-strike` line (`PolityView.tsx:2523-2534`) with one line per ordered operative built from `describeOperativeReadiness(campaign, 'zersetzung', op)` (or drop it once `operatives.length > 0`); pin with a source test in `operativeDirective.test.ts`.

## Confidence

- **High** for Z87-01, Z87-02 and Z87-03: the branches, selectors and handlers were read directly and quoted above.
- **Medium** for Z87-04, Z87-05, Z87-06 and Z87-08: these are balance and design-taxonomy judgements, and whether a hegemon can actually afford the spend was not measured.
- **Medium** for the claim that no Zersetzung E2E exists: based on a filename and grep search of `tests/e2e`, not a full suite enumeration.

**Unverified:**

- Did not run `npm test`, `npm run lint`, `npm run build`, any E2E or any browser; no screenshot was taken.
- Did not invoke the engine: the disenfranchised-strike repro and the 1,080 DA board clear are hand-derived from the tables (`simple_sabotage` 45 DA, −9; starting influence 78/70/64/68), not executed.
- Did not verify that a hegemon actually holds 1,080 DA at the gate; the affordability claim is conditional.
- Not reviewed here: the 3D Zersetzung performance (`src/components/Zersetzung3D.tsx`), mass-propaganda surfaces (seat 15), the asylum interior (seat 18), or legacy saves as actually loaded.
- Did not read every line of `propagandaEngine.test.ts` (486 lines); searched test names and relevant assertions only.

Only file written is this report. No app/tests/git changes.
