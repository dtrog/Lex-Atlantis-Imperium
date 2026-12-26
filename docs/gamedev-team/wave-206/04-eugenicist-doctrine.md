# Eugenicist Review

## Verdict

Conditional pass, **Grade B+**. The heredity/breeding engine remains faithful and safe: the three Wave-98 heredity defects are still closed, Wave-201's one P1 (EU-201-01, the stale birth-dice seed) is now resolved by the Wave-202 doctrine rewrite that deleted the dev-spec formula from `doctrine/arena-breeding-gambling.md`, and no P0/P1 safety defect exists. The new Wave-203 Imperator cull/replenish holds the specific doctrine invariant it was asked to hold — **no blooded Mädchen → no cull** — verified both by a 14-case unit suite and by a direct probe (no Mädchen and an enrolled-but-unblooded Mädchen both leave 21 citizens untouched; a blooded Mädchen culls 21→3). The remaining gaps are fidelity, not safety: the cull/replenish has no in-world Markus-Vellus passage at all (the cull writes chronicle entries with no doctrinal clause, and the replenish leans on the generic §0.1), the cull is keyed to *ever*-blooded rather than *this-cycle* slaughter, and three Wave-201 heredity P2s (vat-death remains, sealed-Junge ledger verdict, empty-approved inheritance) are still open.

## Evidence inspected

Executed this wave (all read-only; the only file written is this report):

- `./node_modules/.bin/tsx --test src/game/imperatorCull.test.ts src/game/imperatorReplenish.test.ts src/game/eugenicsEngine.test.ts src/game/eugenicsGeneticsEngine.test.ts src/game/jungenEugenicsGuard.test.ts src/game/bloodlineRegistry.test.ts src/game/madchenBloodRites.test.ts` → **7 files, 80 cases, exit 0** (imperatorCull 14, imperatorReplenish 12, madchenBloodRites 18, eugenicsGeneticsEngine 10, jungenEugenicsGuard 8, eugenicsEngine 6, bloodlineRegistry 12).
- Direct probe of the cull boundary via `tsx -e` (imports `createInitialCampaign`, `stepImperatorCull`, `livingImperatorCullCitizens`):
  - A — seated Imperator, **no Mädchen** → citizens stay **21**, `imperatorCull` ledger absent.
  - B — seated Imperator, **enrolled but unblooded** Mädchen (`enrolled: true`, no `firstBloodCycle`) → citizens stay **21**, ledger absent.
  - C — seated Imperator, **enrolled + blooded** Mädchen (`firstBloodCycle: 5`) → citizens **3**, `totalCulled: 18`, `totalWaves: 3`.
- Read `src/game/imperatorCull.ts` (484 lines) end-to-end: `stepImperatorCull:336-345` (office gate `:338`, blooded-Mädchen gate `:339`, once-per-cycle `:341`, floor `:342`); `findBloodedMadchen:352-358`; `planImperatorCull:149-195` (floor clip `:159-164`); `cullEntry:232-248` (no `clauseRef`); `isImperatorCullExempt:92-102`; `livingImperatorCullCitizens:105-110`.
- Read `src/game/imperatorReplenish.ts` (375 lines) end-to-end: `IMPERATOR_POPULATION_FLOOR = 21` and `IMPERATOR_REPLENISH_CLAUSE = '§0.1 Voluntas Imperatoris'` (`:26-27`); floor cap `:251` and `:313`; 75-DA donative `:260`.
- Grep for production callers: `stepImperatorCull` is invoked only from `src/game/strategyEngine.ts:4856` (the advanceGlobalCycle hook); `applyImperatorCull`/`planImperatorCull` are reached only through `stepImperatorCull:343` and tests; `noteMadchenCullSlaughter` is called from `src/game/madchenExecutions.ts:482`.
- Re-read the heredity slice: `src/game/eugenicsEngine.ts:41-77` (`isHeirFit` sealed-Junge `:68`, rejected-wins `:74`, empty-approved-true `:75`), `src/game/bloodlineRegistry.ts:190-206` (`collectHeirs` no sealed check, `fit = true` default), `src/game/lifeSimEngine.ts:1208-1227` (`inheritedHeirTraits` empty-approved early-return `:1216`), `src/game/eugenicsGeneticsEngine.ts:127` (`recordDeed` only, no `recordRemains`).
- Read doctrine: `doctrine/atlantis-jungen.md` (77 lines), `doctrine/atlantis-maedchen.md` (38), `doctrine/eugenics-doctrine.md` (40), `doctrine/office-practica.md` (32), `doctrine/arena-breeding-gambling.md` (72). Grep for `cull|Imperator|Voluntas|vet|replenish|floor|blooded|First Blood|slaughter` across `doctrine/` — **no cull/replenish passage exists**; the only hits are First Blood (`atlantis-maedchen.md:11`), the arena Imperator-Demands card (`arena-breeding-gambling.md:18`), and the five office practica (`office-practica.md:14-20`, which lists Eugenicist/Chemist/Psychiatrist/Executioner/Libitinarius — no cull/replenish).
- Read `docs/gamedev-team/wave-201/00-synthesis.md` (67 lines): W2-RT-201-01 (gate the cull on a blooded Mädchen + cap vet at 21) is the Wave-201 Redteam finding Wave 203 implemented; my Wave-201 tasks W2-EUGENICS-DOCTRINE-SEED-201 and W2-EU-201-02/03/04 are the backlog this wave builds on.

## Findings

| ID | Severity | Evidence (file:line / command) | Impact + repro | Recommended fix |
|----|----------|-------------------------------|----------------|-----------------|
| EU-206-01 | P2 | `imperatorCull.ts:232-248` `cullEntry` writes no `clauseRef`; `imperatorReplenish.ts:27` cites only `'§0.1 Voluntas Imperatoris'`; `doctrine/eugenics-doctrine.md` + `doctrine/office-practica.md` (read end-to-end) contain no cull/replenish passage | The Imperator's cull (18 citizens in one advance, down to 3) and the Voluntas vet/replenish are a headline power with **no in-world Markus-Vellus text**; the in-game Codex shows "The Imperator's cull takes N" with no doctrinal warrant, unlike every office practice. Repro: seat Imperator, blooded Mädchen, advance a cycle, read `polityChronicle[0]` — no clause. | Add a short conceptual passage (no numbers) to `doctrine/atlantis-maedchen.md` or `doctrine/eugenics-doctrine.md` framing the cull as answering the blooded Mädchen's slaughters and the vet/replenish as Voluntas; per Wave-202 keep it lore, never a dev spec. Cross-lane: doctrine lore is Storyteller/Markus-Vellus owned.
| EU-206-02 | P2 | `findBloodedMadchen` `imperatorCull.ts:352-358` requires only `firstBloodCycle !== undefined` (ever-blooded); `stepImperatorCull:339-343` fires whenever above the floor | The gate is keyed to *ever*-blooded, not *this-cycle* slaughter, so the header's claim "the cull answers the Mädchen's own slaughters" (`imperatorCull.ts:20-22`) over-reaches: a blooded Mädchen keeps the cull armed every cycle and re-culls to 3 after each replenish even when she slaughtered nobody that cycle. Repro: probe C (`firstBloodCycle: 5`), then advance any later cycle — the cull fires with zero fresh slaughters. | State the "ever-blooded" rule in the doctrine passage (preferred — the code is deterministic and safe), or key the cull on a per-cycle slaughter signal.
| EU-206-03 | P2 | `eugenicsGeneticsEngine.ts:127` records only `recordDeed`; `doctrine/eugenics-doctrine.md:18` promises "Every cull or lineage purge queues its dead directly to the Libitinarius" | A subject who dies in the gene-vat leaves no Libitinarius remains record and is not struck from the Bloodline Ledger roll, so the doctrine's ledger promise is false for the most on-brand eugenics death. Still open from Wave-98 E98-05 / Wave-201 W2-EU-201-04. | In the `perished` branch of `experimentGenetics`, call `recordRemains` with a cause like "perished in the gene-vat" and count it in `struckCount`.
| EU-206-04 | P2 | `eugenicsEngine.ts:68` returns true for `isJungenSealed`; `bloodlineRegistry.ts:200-206` `collectHeirs` calls `isHeirFit` without any sealed check (`fit = true` default) | The Bloodline Ledger renders an enrolled Junge as **FIT**, contradicting the Wave-124 rule "never UNFIT and never FIT" (`eugenicsEngine.ts:67`). Still open from Wave-201 W2-EU-201-02. | In `collectHeirs`, render a sealed Junge as **SEALED** (a third verdict) instead of the FIT/UNFIT of `isHeirFit`.
| EU-206-05 | P2 | `lifeSimEngine.ts:1216` `if (approved.length === 0) return pair;` | With a policy that rejects a trait but approves nothing, newborns still inherit the rejected trait, and the doctrine never states this fallback. Still open from Wave-201 W2-EU-201-03. | Filter rejected traits even when the approved list is empty, or state the fallback in `doctrine/eugenics-doctrine.md`.

Already strong (do not regress):

- **The three Wave-98 heredity P1s remain closed** — two-parent stat variance, name-independence of the birth die, and sex-by-ordinal — covered by `eugenicsEngine.test.ts` + `bloodlineRegistry.test.ts` (both pass).
- **EU-201-01 is resolved.** `doctrine/arena-breeding-gambling.md` is now 72 lines of pure lore with no birth-dice seed formula, and Wave-202 permanently retired the doc-parity machinery. I do not propose restoring `docParity*`/`test-parity*`/`parity-manifest` and no longer ask for an `arenaDocParity` pin.
- **The cull is safe and deterministic.** The player is exempt by id and by name (`isImperatorCullExempt:92-102`); operatives, heirs, slaves and prisoners sit outside the roll (`livingImperatorCullCitizens:105-110`); it runs once per cycle (`lastCycle` check `:341`) and clips the final wave to the 3-survivor floor (`planImperatorCull:159-164`). A default/pre-Imperator save is returned unchanged.
- **The replenish is bounded.** It refuses above the 21-citizen floor (`imperatorReplenish.ts:251`, `:313`), refuses an unaffordable donative (`:321`), and generates complete agents, never stubs (`:141-191`).

## Wave-2 task

**W2-EUGENICS-CULL-ANCHOR-206 — anchor the Imperator cull/replenish to doctrine.**

- Goal: give the cull (and its blooded-Mädchen precondition) an in-world Markus-Vellus passage, closing EU-206-01 and the wording half of EU-206-02. Today the cull is clause-less and the replenish leans on a generic §0.1.
- Files: `doctrine/atlantis-maedchen.md` (preferred — the cull answers her slaughters) or `doctrine/eugenics-doctrine.md`; optionally a one-line `clauseRef` on `cullEntry` `imperatorCull.ts:232-248` pointing at the new passage.
- Acceptance: (1) a conceptual passage states the cull answers a blooded Mädchen and never fires without one; (2) the new text contains **no dev-spec numbers** (no "5–10 waves", "3 survivors", "21 floor", "75 DA"); (3) no test asserts on doctrine prose (Wave-202 forbids doctrine-prose/parity tests); (4) `npm run lint` clean.
- Out of scope: changing `imperatorCull.ts`/`imperatorReplenish.ts` logic or any floor/wave number; restoring doc-parity machinery; numeric rebalancing. Doctrine lore is owned by the Storyteller/Markus-Vellus seats — this seat proposes the passage, the lore owner files it.
- Runner-up: **W2-EUGENICS-LEDGER-SEALED-206** — `bloodlineRegistry.ts:200-206` render a sealed Junge as SEALED (EU-206-04), re-anchoring Wave-201 W2-EU-201-02.

## Confidence

High on the cull gate: the invariant "no blooded Mädchen → no cull" is asserted by `imperatorCull.test.ts:328` and `:451` (both pass) and by my independent probe (A and B leave 21 citizens, C culls to 3). High on the still-open heredity P2s — I re-read each anchor line this wave and they are unchanged from Wave-201. Medium on the doctrine-orphaning severity: it is a genuine lore gap but the fix crosses into Storyteller/Markus-Vellus-owned files, so its priority is a synthesis call, not mine.

Unverified:

- Did not run the full `npm test` fleet or `npm run lint` (ran only the seven focused test files above).
- Did not render the in-game Codex in a browser; the "no doctrine passage" finding is a text-level grep/read, not a visual check.
- Did not reproduce EU-206-02 beyond the single probe (`firstBloodCycle: 5`, one advance); the "re-culls after each replenish" claim is inferred from `stepImperatorCull:339-343`.
- Did not re-read `doctrine/lore-doctrine-and-culture.md` and `doctrine/gameplay-complete-guide.md` end-to-end this wave (they were grepped for the cull/voluntas/floor terms only).

Read-only review; only file written is this report.
