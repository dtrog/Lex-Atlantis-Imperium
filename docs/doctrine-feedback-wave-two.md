# AgentTeams Wave Two — doctrine that answers back

**Date:** 2026-12-23  
**Status:** four slices shipped and live-verified; pose, trial, crowd-body and combined playtest remain for the next wave  
**Receipt:** [wave-two-doctrine-feedback-proof.json](art/wave-two-doctrine-feedback-proof.json)

The approved eight-member AgentTeams roster was resumed for a second wave of bounded follow-ups from its own reviews. Four tasks started. Three landed from teammates: the Asylum ward, the Eugenics strains and Markus Vellus's Unwritten Name. The verdict-camera owner was interrupted by a provider 402 spending-limit error; after the user resumed the task, the captain completed its live verification. The remaining posture, trial, crowd-body and combined-playtest tasks are the next wave. This guide claims only what landed.

## 1. The Asylum ward reads back psychiatric treatment

Before this slice, the Asylum Isle 3D dossier said only `Inmates held: N` and the Medicus line was a constant. Now `psychWardTally(campaign)` in `src/game/officePractices.ts` reads every ward member through the same `stateOf()` used by the 2D cards — including freed twins — and tallies only non-zero altered mental states.

- `asylumStatsLine`: e.g. `Inmates held: 3 · feral 1 · serene 1 · steady 1 · Panopticon ward · Medicus Animi on duty`.
- `medicusStatsLine`: `Medicus Animi · 3 held · the sand reads: feral 1 · serene 1 · steady 1`.
- An empty ward keeps the old wording; advancing care from session to session changes the actual text, not a cached count. `src/components/ImperiumWorld3DView.tsx` uses both helpers at the asylum and Medicus world entities.
- New `src/game/wardReadback.test.ts`: seven tests covering empty and mixed wards, twins, real treatment changes and view wiring. No rules, cost, save field or balance was changed.

**Deferred in the review, not claimed:** ward-mesh colour changes and the PSYCH-07 latch/no-decay design remain out of scope.

## 2. Strain Phenotype on the Sand

A splice wrote a strain name but the arena slave unit ignored it for two of the three strains. `src/game/strainPhenotype.ts` is now the one read-only translation from the stored splice text to the body the sand sees:

| Stored strain | Armour | Move range | Extra attack side |
| --- | ---: | ---: | --- |
| Unspliced / unreadable legacy text (`Unrefined`) | 2 | 3 | none |
| Legion | 3 | 3 | none |
| Venator | 2 | 4 | none |
| Oracle | 2 | 3 | its existing Lucid bonus remains +10% attack and +4 shield |

`combatEngine.ts` uses `splicedArenaPhenotype` only for the enslaved-fighter branch. `officePractices.ts` and the Eugenics preview now name the current strain and print real before → after arena numbers, plus warnings when a capped slave gains nothing and when an Oracle promotion clears Lucid. Unknown free text normalizes to Unrefined rather than granting a phantom trait. Costs, tier gates, caps, once-per-cycle limits and the Ludi Monstrorum gate do not change.

Tests: new `src/game/wave40StrainPhenotype.test.ts` plus existing eugenics suites verify preview parity against the created unit, all three strains, legacy text and modifiers. **Deferred:** the 3D strain palette (`CombatArena3D.tsx` was reserved for the camera owner) was not implemented; the arena's physical armour/move values are live.

## 3. The Unwritten Name (Nomen Indictum)

`src/game/chanceryVeil.ts` adds a deterministic Shadow Council intervention on the day an enrolled, graduated Mädchen draws her first blood.

- **Offer:** Council → Shadow Politics, only while Markus Vellus holds power, the girl is enrolled and Elite, `firstBloodCycle === campaign.cycle`, no earlier veil exists for her and the purse holds at least **50 DA**.
- **Seal:** `chancery-veil-seal`, −50 DA, +3 shadow, −2 ethical score, Markus displeasure −6. The deterministic witness id is `veil:<cycle>:<heirId>` (no RNG, clock or cryptography). A pending veil is recorded in the typed `campaign.chanceryVeils[]` and survives save normalization. No Censor's Ledger deed and no Chronicle entry names her while it holds.
- **While it holds:** her covert operations gain **+0.05** success chance and heat gain is **×0.5, rounded up**. Decline is free and lapses the offer.
- **Exposure:** at `cycle + 4`, unless State Control was at least 70 when sealed (then it is shielded and never surfaces in play), the record burns: a public `zersetzung` deed and Chronicle entry name her, plus **+12 suspicion, −4 dominance, +8 displeasure, +10 heat**. One deterministic record per girl; no stacking.
- **UI:** the Council card shows the offer, cost, pending record or exposure receipt. **Deferred:** an arena HUD marker beside the bloodlust meter and an extra Lacuna-wall plaque were not built; the Council card is the only surface.

**Live receipt (teammate E2E, `tests/e2e/chancery-veil.mjs` → `ok:true`):** at cycle 5 Sexta Vex's offer appeared; sealing left the purse 1000 → 950, shadow 0 → 3, ethical score 0 → −2, Markus displeasure 20 → 14, deeds 0 → 0, chronicle entries 3 → 3. The saved record was `{id: 'veil_5_heir_e2e_veil', exposesOnCycle: 9, witnessHash: 'veil:5:heir_e2e_veil', exposed: false}`. Screenshot: [chancery-veil-live.png](screenshots/chancery-veil-live.png).

## 4. The verdict camera puts the watching city in the frame

The old verdict shots looked down at the pair from a narrow lens: establish top-frustum clearance was **+2.05°** and the strike was **−0.80°**, so the tiers and crowd vanished above the frame. `src/game/arenaVerdictCamera.ts` now plans both shots from the real pair midpoint and heading. The lens stays within **8.6 m of the arena centre** (SAND_RADIUS 9.6 − 1.0), the top of the establish frame clears the horizon by at least **14°** and the strike by at least **4°**, all actors stay within **92% of the frame half-width**, and a pair near the wall swings the lens toward the sand rather than into the cavea. `CombatArena3D.tsx` cuts to the wide wind-up plan at verdict start and pushes into the tighter strike plan on the contact beat for **both Humiliation and fatality**. Timings, scores, HUD layout, props and the existing laugh/cheer crowd reactions are unchanged; reduced-motion mode leaves the camera where it was.

- **Geometry:** 9/9 focused tests pass, including an exhaustive **9,072-plan** sweep over 16:9, 4:3 and 1:1, spreads 0–6, midpoints up to 8.5 m and 12 headings. Worst lens radius **8.600 m**, worst wind-up clearance **16.90°**, worst strike **13.60°**, worst frame fraction **0.920**.
- **Live Humiliation, 1440×900:** wind-up fov **44°**, radius **7.21 m**, clearance **17.91°**; settled strike fov **36.1°**, radius **5.69 m**, clearance **14.73°**. Grade 53→65; stage 1416×890, root scroll 900=900. Screenshots: [wind-up](screenshots/arena-humiliation-windup-live.png), [strike](screenshots/arena-humiliation-strike-settled-live.png).
- **Live fatality (Imperial Judgment), 1440×900:** wind-up fov **44°**, radius **5.50 m**, clearance **16.90°**; settled strike fov **36.1°**, radius **4.07 m**, clearance **13.62°**. Stage 1416×890 before restore and 1416×756 after; no scroll. Screenshots: [wind-up](screenshots/arena-fatality-windup-live.png), [strike](screenshots/arena-fatality-strike-settled-live.png), [restored](screenshots/arena-fatality-restored-live.png).
- The live checks read `data-arena-verdict-camera` at wind-up and after the push-in settles; the proof screenshots show the tiers and watching crowd behind the pair. The diagnostic is removed at restore. Two earlier fatality attempts ended in a Chrome renderer/CDP timeout before the third run completed with `EXIT:0`.

After the camera passed, the scheduler dispatched the next task, w2-fallen (holding the fallen victim's defeat pose through windup), but the motion worker stopped immediately on a provider **402** spending-limit error before reporting any change. No w2-fallen code is claimed. The vetting "Trial of the Thumb" (w2-trial), post-verdict crowd-body choreography (w2-crowd) and combined wave-two playtest (w2-playtest) remain blocked behind it. Existing earlier work such as crowd cheer/laugh triggers and the verdict reactions remains as it was.

## Final gates

- `npm run lint`: exit 0 after all teammate and captain edits.
- `npm test` after the camera proof and docs: **2,464 tests, 2,464 pass, 0 fail** in 25.82s (includes concurrent workspace additions); camera 9/9, including its 9,072-plan sweep.
- `git diff --check`: exit 0.
- The blood-rite official E2E separately exited 0; see [madchen-blood-rites.md](madchen-blood-rites.md).

The proof manifest hashes the new modules, test files, integration points, live screenshot and gate logs. No new commit was made; the shared working tree already contained earlier uncommitted waves.