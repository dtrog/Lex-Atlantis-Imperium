# Eugenicist Review

## Verdict

Conditional pass, **Grade B+** (held, with one headline reservation). Heredity/breeding is faithful and safe and is now fully doctrine-anchored: the breeding engine implements §12.4 *Lex Sanguinis Militaris* — *"Semen militis, miles futurus"* / *"Service within the Legio Organica is a hereditary duty passed through the bloodline"* (`doctrine-prompt.json:773-776`). The Wave-203 cull/replenish holds its invariant (**no blooded Mädchen → no cull**, probe + 14-case suite), and the cull is *not* orphaned — it is Volumen 0 §0.1 *"Voluntas Imperatoris suprema lex"* (`doctrine-prompt.json:19-22`). **The reservation:** succession is staged as bloodline-only, but the canonical doctrine now makes resonance the *primary and binding* succession factor — §16.4 *Probatio Resonantiae* (`doctrine-prompt.json:981-984`) requires every nominee (§1.15) to receive a Resonance Score (alignment with the founding spirit, §16.1 Speculum Mentis) for the Hereditary Council (§2.3), and the game has no resonance mechanic at all. That is a heredity-vs-resonance gap, not a safety defect, so the grade stands but the synthesis should treat §16.4 as binding. The cull-anchor findings (EU-206-01/06) are **unaffected** by resonance — the cull is a population action, not a succession validation.

## Evidence inspected

Executed this wave (all read-only; the only file written is this report):

- `./node_modules/.bin/tsx --test src/game/imperatorCull.test.ts src/game/imperatorReplenish.test.ts src/game/eugenicsEngine.test.ts src/game/eugenicsGeneticsEngine.test.ts src/game/jungenEugenicsGuard.test.ts src/game/bloodlineRegistry.test.ts src/game/madchenBloodRites.test.ts` → **7 files, 80 cases, exit 0**.
- Direct probe of the cull boundary via `tsx -e` (`createInitialCampaign`, `stepImperatorCull`, `livingImperatorCullCitizens`): A — no Mädchen → **21**, ledger absent; B — enrolled-but-**unblooded** → **21**, ledger absent; C — enrolled+**blooded** (`firstBloodCycle:5`) → **3**, `totalCulled:18`, `totalWaves:3`.
- Read `src/game/imperatorCull.ts` (484): `stepImperatorCull:336-345`; `findBloodedMadchen:352-358`; `planImperatorCull:149-195`; `cullEntry:232-248` (**no `clauseRef`**); `isImperatorCullExempt:92-102`; `livingImperatorCullCitizens:105-110`. Sole caller `strategyEngine.ts:4856`.
- Read `src/game/imperatorReplenish.ts` (375): `IMPERATOR_POPULATION_FLOOR=21`, `IMPERATOR_REPLENISH_CLAUSE='§0.1 Voluntas Imperatoris'` (`:26-27`).
- Read the heredity slice: `eugenicsEngine.ts:41-77` (`isHeirFit` sealed `:68`, rejected-wins `:74`, empty-approved `:75`), `bloodlineRegistry.ts:190-206` (no sealed check, `fit=true` default), `lifeSimEngine.ts:1208-1227` (`:1216`), `eugenicsGeneticsEngine.ts:127` (`recordDeed` only).
- **Canonical doctrine (this re-evaluation):** `doctrine/theory-codex/doctrine-prompt.json` (19 volumens, 151 sections). Read `§2.3` Hereditary Council (`:220-223`), `§12.4` Lex Sanguinis Militaris (`:773-776`), Volumen 16 De Speculo Aeterno `§16.1`–`§16.5` (`:962-990`), Volumen 17 `§17.4` (`:1021-1022`), Volumen 18 `§18.2`/`§18.5` (`:1041`, `:1059`). Read `Atlantis_AI_Governance_Framework.txt` (349): Emperor "reigns but does not rule" (`:13`, `:75`), Prime AI executes (`:22`). The `.md` copy I reviewed earlier is **superseded** (16 volumens; the `.json` adds Volumina 16–18).
- Read `docs/gamedev-team/wave-201/00-synthesis.md` (67): W2-RT-201-01 is the Wave-203 cull the team implemented; my Wave-201 backlog is W2-EUGENICS-DOCTRINE-SEED-201 and W2-EU-201-02/03/04.

## Findings

| ID | Severity | Evidence (file:line / command) | Impact + repro | Recommended fix |
|----|----------|-------------------------------|----------------|-----------------|
| EU-206-07 | P2 | `doctrine-prompt.json:981-984` §16.4 "any entity nominated for succession (§1.15) must undergo a 'Probatio Resonantiae'… 'Resonance Score'—a measure of their alignment with the founding spirit—shall be submitted to the Hereditary Council (§2.3) as a primary and binding factor"; vs `eugenicsEngine.ts:65-77` `isHeirFit` (traits/stat-variance/Junge-seal only) and `bloodlineRegistry.ts:190-206` (no resonance) | **New — heredity-vs-resonance gap.** Succession is validated by bloodline alone; the doctrine makes resonance the primary binding factor via the §16.1 Speculum Mentis (`doctrine-prompt.json:966`) under the Manus Velium. There is no Trial of Resonance, no Resonance Score, no Hereditary Council step in the engine. Repro: designate an heir — `isHeirFit` returns on traits, and no resonance is ever computed. | Either add a resonance mechanic (a Speculum-Mentis alignment score feeding heir fitness), or, if out of scope now, state in `doctrine/eugenics-doctrine.md` that the Trial of Resonance is a not-yet-staged ceremony so the docs stop over-promising. Cross-lane: succession feature, beyond a review seat.
| EU-206-01 | P2 | `imperatorCull.ts:232-248` `cullEntry` writes **no `clauseRef`**; `imperatorReplenish.ts:27` cites `§0.1`; `doctrine-prompt.json:19-22` §0.1 *"Voluntas Imperatoris suprema lex"* | **Holds under resonance.** The cull is a *population* action on citizens (`livingImperatorCullCitizens:105-110`), not a succession validation, so §16.4 does not change it. The cull is constitutionally valid (§0.1/§0.4) but *under-cited* — only the chronicle omits the citation; the blooded-Mädchen trigger has no lore passage. | Add `clauseRef: '§0.1 Voluntas Imperatoris'` to `cullEntry`; write a no-numbers Volumen-0 passage for the blooded-Mädchen trigger.
| EU-206-02 | P2 | `findBloodedMadchen` `imperatorCull.ts:352-358` requires only `firstBloodCycle !== undefined`; `stepImperatorCull:339-343` fires whenever above floor | **Holds.** Gate is *ever*-blooded, not *this-cycle* slaughter; a blooded Mädchen re-culls to 3 after each replenish with zero fresh slaughters. Repro: probe C then advance any later cycle. | State the "ever-blooded" rule in the new doctrine passage, or key the cull on a per-cycle slaughter signal.
| EU-206-06 | P2 | `Atlantis_AI_Governance_Framework.txt:13` "the Emperor 'reigns but does not rule'… does not exercise direct political or executive power"; `:75` Table 1; vs `imperatorCull.ts:265-322` | **Holds.** The cull is the Imperator's most direct executive act, in tension with the framework's separation of powers (Prime AI executes, `:22`). Volumen 0 resolves it as law but never names the cull as the reserved sovereign exception. Mitigating: automatic standing decree in the game loop (`strategyEngine.ts:4856`). | One Scholia/framework sentence naming the cull/vet as the reserved *Voluntas Imperatoris* exception to "reigns but does not rule."
| EU-206-03 | P2 | `eugenicsGeneticsEngine.ts:127` `recordDeed` only; `doctrine/eugenics-doctrine.md:18` promises Libitinarius remains | **Holds, subsumed under EU-206-07.** A vat death (bloodline carrier termination) leaves no Libitinarius remains, so the lineage strike is incomplete. Still open Wave-98 E98-05 / Wave-201 W2-EU-201-04. | In the `perished` branch call `recordRemains` ("perished in the gene-vat").
| EU-206-04 | P2 | `eugenicsEngine.ts:68` returns true for `isJungenSealed`; `bloodlineRegistry.ts:200-206` no sealed check | **Holds.** Ledger renders an enrolled Junge **FIT**, against Wave-124 "never UNFIT and never FIT" (`eugenicsEngine.ts:67`). | Render a sealed Junge as **SEALED** in `collectHeirs`.
| EU-206-05 | P2 | `lifeSimEngine.ts:1216` `if (approved.length === 0) return pair;` | **Holds.** Rejected traits still inherited when the approved list is empty; no doctrine states this fallback. | Filter rejected traits even when `approved` is empty, or state the fallback.

Already strong (do not regress):

- **The three Wave-98 heredity P1s remain closed** (two-parent variance, name-independent birth die, sex-by-ordinal) — `eugenicsEngine.test.ts` + `bloodlineRegistry.test.ts` pass.
- **EU-201-01 is resolved** — `doctrine/arena-breeding-gambling.md` is 72 lines of pure lore; Wave-202 retired doc-parity. I do not propose restoring `docParity*`/`test-parity*`/`parity-manifest`.
- **Heredity is now explicitly anchored** — §12.4 *Lex Sanguinis Militaris* (`doctrine-prompt.json:773-776`) states hereditary bloodline duty, which `inheritedHeirTraits` + `heirStatVariance` (`lifeSimEngine.ts:1185-1225`) implement.
- **Lineage purge is doctrine-anchored** — `terminateUnfitLineage` → `recordRemains` (`eugenicsEngine.ts:181-206`) maps to §1.2 *Edictum Stirpis Abolendae* (`doctrine-prompt.json:111`) and §16.5 "total oblivion of the perpetrator and their entire lineage (§1.2)" (`:990`).
- **The cull is safe and deterministic** — player-exempt (`isImperatorCullExempt:92-102`), heirs/operatives/slaves outside the roll (`livingImperatorCullCitizens:105-110`), once per cycle (`:341`), floor-clipped (`planImperatorCull:159-164`).
- **The replenish is bounded** — refuses above 21 (`imperatorReplenish.ts:251`, `:313`) and unaffordable (`:321`); complete agents, never stubs (`:141-191`).
- **The shadow councils are not the cull's home** — §2.10 Concilium Umbrae (`:285-290` .md) is containment of forbidden codices; §13.6 Manus Velium is covert barbarian influence; §16.5 makes the Umbra the *Speculum Mentis* vault-keeper, not the culler. The cull belongs to Volumen 0.

## Wave-2 task

**W2-EUGENICS-RESONANCE-206 — reconcile succession with §16.4 Trial of Resonance (primary).**

- Goal: close EU-206-07 — the doctrine makes the Resonance Score (§16.4) "a primary and binding factor" in the Hereditary Council's (§2.3) validation, but the engine scores heirs by bloodline alone. Give succession a resonance axis or an honest placeholder.
- Files: `src/game/eugenicsEngine.ts` (`isHeirFit:65-77`) and/or `src/game/bloodlineRegistry.ts` (`collectHeirs:190-206`) to consume a resonance score; `doctrine/eugenics-doctrine.md` to state the Trial of Resonance ceremony if the mechanic is deferred.
- Acceptance: (1) heir fitness reads a resonance input (a Speculum-Mentis alignment value, seeded deterministically) OR the doctrine explicitly marks the Trial as not-yet-staged; (2) `isHeirFit` no longer conflates "bloodline fit" with "§2.3-validated successor"; (3) `./node_modules/.bin/tsx --test src/game/eugenicsEngine.test.ts src/game/bloodlineRegistry.test.ts` still exit 0; (4) no doctrine-prose/parity test (Wave-202).
- Out of scope: implementing the full §16.1 Speculum Mentis / Manus Velium simulation; changing cull/replenish logic; restoring doc-parity.
- Runner-up A: **W2-EUGENICS-CULL-ANCHOR-206** — `clauseRef` on `cullEntry` `imperatorCull.ts:232-248` + a no-numbers Volumen-0 passage + one framework-reconciliation line (EU-206-01/06).
- Runner-up B: **W2-EUGENICS-LEDGER-SEALED-206** — `bloodlineRegistry.ts:200-206` render a sealed Junge as SEALED (EU-206-04).

## Confidence

High on the cull gate (probe A/B/C + `imperatorCull.test.ts:328`/`:451`). **Raised** on heredity anchoring (§12.4, §1.2/§16.5 lineage purge). High on the still-open bloodline P2s (anchor lines re-read this wave). Medium on EU-206-07 severity: §16.4 is clearly binding in the canon, but whether the team stages a full resonance mechanic or an honest lore placeholder is a synthesis call. Medium on EU-206-06: the "reigns but does not rule" text operates at the meta (human↔AI) layer.

Unverified:

- Did not run the full `npm test` fleet or `npm run lint` (only the seven focused test files).
- Did not render the in-game Codex; "no clause" and "no resonance mechanic" are text-level grep/read findings.
- Did not reproduce EU-206-02 beyond the single probe (`firstBloodCycle:5`, one advance).
- Read `doctrine-prompt.json` selectively (§0.1, §1.2/§1.15, §2.3, §12.4, Volumina 16/17/18 key sections), not all 151 sections end-to-end.

## Doctrine re-evaluation

Second re-evaluation — the `.md` I cited last round was the 16-volumen copy; the canonical `.json` has 19 volumens and adds Volumina 16–18, which change the succession picture. Deltas:

- **New finding EU-206-07 (P2).** §16.4 *Probatio Resonantiae* (`doctrine-prompt.json:981-984`) makes the Resonance Score — alignment with the founding spirit, measured by the §16.1 Speculum Mentis (`:966`) — "a primary and binding factor" in the Hereditary Council's (§2.3, `:220-223`) validation of a §1.15 nominee. The engine scores heirs by bloodline only (`isHeirFit` `eugenicsEngine.ts:65-77`), so the game's succession is bloodline-only where the doctrine is resonance-first. This is the heredity-vs-resonance tension the lead flagged; it supersedes my prior treatment of succession as purely bloodline.
- **EU-206-01/06 (cull) confirmed unchanged.** The cull targets citizens (`livingImperatorCullCitizens:105-110`), not succession candidates, so §16.4 does not alter the cull's §0.1 anchor or the "reigns but does not rule" tension. Their fixes stand.
- **EU-206-03/04/05 remain, now read as sub-gaps of EU-206-07** — they are defects within the bloodline axis, but even a perfect bloodline engine omits the resonance axis the canon makes binding.
- **Volumina 17/18 noted, not in seat scope.** §17.4 *Proiectum Manhattanense* (`:1021-1022`) is energy/weapons (Economist/Wunderwaffen seats); §18.2 *Prima Speculatrix* (`:1041`) and §18.5 *Petitio Atra* (`:1059`) are state-security (a Vultus-Occultus seat). I file no findings on them.

Read-only review; only file written is this report.
