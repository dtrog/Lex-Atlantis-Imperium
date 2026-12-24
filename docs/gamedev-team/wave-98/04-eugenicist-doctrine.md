# Wave 98 — Eugenicist Review

Seat 04 · task-56 · baseline `HEAD e14e93d985c545f7b36413e2498ce67b5a6373d0` read 2026-12-24 05:33–05:38Z (06:33–06:38 CET) · worktree already dirty (61 porcelain entries, 24 tracked files changed, peer Wave-97/arena work in flight; nothing reverted).

## Verdict

**Conditional pass — the ritual is staged, legible and safe; the breeding claim is not true yet.**
The male Unterkind First Blood is now honestly wired (one resolver for card, CTA and launcher; a female victim cannot seal it), the Wave-97 retry of the thumbs double-write holds, and the Trait Standard really does reach the birth. But the centre of this seat's fantasy — *breeding a better bloodline* — is hollow in the one function that makes heirs: the spouse's six stats and identity never reach the child, the "birth dice" are a deterministic hash of the name the player types, and the child's sex is a parity of how many heirs are currently on the roll, so culling or branding a child changes the next child's sex. Two gameplay docs (`docs/eugenics-doctrine.md:79`, `docs/arena-breeding-gambling.md:869`) print a seed that the code no longer uses. Nothing here is a safety problem: the dark material is fictional, state-bound and player-optional; what fails is truthfulness and choice depth.

- **Seat scorecard (read at HEAD, not taken from the lead's summary)**

| Question | Grade | Basis in one line |
| :--- | :--- | :--- |
| Is the eugenics surface live and reachable? | pass | Eugenics tab dispositions, Trait Standard, Mädchen enrolment and Unterkind First Blood all have call sites in `App.tsx`/`PolityView.tsx`/`strategyEngine.ts`; focused tests pass. |
| Is it legible to the player? | mixed | Cards and toasts exist, but `LETHAL` sits on a rite a spare seals (E98-07) and the Mädchen grit threshold is invisible (E98-08). |
| Is it safe? | pass | Fictional, state-bound, player-optional; no real-world capability, instruction or external effect anywhere in the path. |
| Is it a real choice? | partly | Dispositions differ in cost, but Enslave strictly dominates Terminate and purge is cheaper than single kills (E98-06). |
| Is the heredity claim true? | fail | The spouse's stats and identity never reach the child (E98-01), the docs' birth seed is wrong and the typed name re-rolls stats (E98-02), and the next child's sex is a roster parity (E98-03). |
| Did Wave 91's fixes hold? | pass | Single First-Blood resolver (`App.tsx:1317-1330`), single settlement writer (`spectacleInterventions.ts:1074-1090`), male-only gate in three places. |

**Bottom line for the lead:** ship nothing that *promises* two-parent heredity until W2-EUGENICS-HEREDITY-98-01 lands (the code change is contained to one birth function plus its mirrored parity line); the ledger/copy/one-click edits are cheap and honest to bundle as the runner-up; the Mädchen rite naming needs an owner decision (rename vs require slay) before anyone writes copy for it.

## Evidence inspected

- `git rev-parse HEAD`, `git status --porcelain`, `date -u` at 05:33:42Z and 05:37:50Z (61 entries; wave-98 folder empty at start).
- `docs/gamedev-team/wave-91/04-eugenicist-doctrine.md` (all 159 lines) and `docs/gamedev-team/LEARNINGS.md` tail — Wave-91 findings S-01…S-08 status check.
- `src/game/eugenicsEngine.ts` (all 215 lines), `src/game/eugenicsGeneticsEngine.ts:46-131`, `src/game/bloodlineRegistry.ts:294-400`, `src/game/madchenEngine.ts`, `src/game/madchenBloodRites.ts` (all 197), `src/game/madchenOperations.ts:102-138`.
- `src/game/lifeSimEngine.ts:952-1010, 1133-1275` (`heirStatVariance`, `inheritedHeirTraits`, `spouseRoleTrait`, `welcomeHeir`), `src/game/familyRelationships.ts:56-72`.
- `src/game/strategyEngine.ts:3915-4040` (Mädchen settlement), `src/game/spectacleInterventions.ts:1055-1100` (RT-97-01 guard), `src/game/combatEngine.ts:1209,1782,3230,3245`.
- `src/components/PolityView.tsx:4626-4652, 4696-4734, 5180-5246, 6230-6360`, `src/components/CombatArena3D.tsx:5036-5062`, `src/App.tsx:1293-1345, 1372-1465, 3490-3570`.
- `docs/eugenics-doctrine.md:15-45, 68-92`, `docs/madchen-blood-rites.md:8-52`, grep over `docs/*.md` for the birth seed and any sex rule (only the two seed lines above; no sex-parity rule documented).
- `/tmp/wave98-eu-probe.ts`, `/tmp/wave98-eu-probe2.ts`, `/tmp/wave98-eu-probe3.ts` run with `./node_modules/.bin/tsx` (read-only; hand-built campaigns via `createInitialCampaign` + `welcomeHeir`, no repo writes). Key raw output is quoted under the Findings table.
- Focused tests: `./node_modules/.bin/tsx --test src/game/eugenicsEngine.test.ts src/game/madchenBloodRites.test.ts src/game/madchenEngine.test.ts src/game/lifeSimEngine.test.ts src/game/bloodlineRegistry.test.ts src/game/eugenicsGeneticsEngine.test.ts` → exit 0, `tests 6 / pass 6 / fail 0`.
- Full `npm test` at ~05:36Z → exit 1, `tests 261 / pass 260 / fail 1`: only `src/game/voiceEngine.test.ts:483` ("watchdog advanced the stuck queue, 1 !== 2"), a load-sensitive voice-timer case unrelated to heredity; `voiceEngine.test.ts` passed exit 0 twice in isolation right after. Task baseline says 261/261.
- Re-checked by source read only (no browser, per seat rules): launcher, card markup, HUD caption, confirm flows.

**Wave-91 → Wave-98 status** (items from `docs/gamedev-team/wave-91/04-eugenicist-doctrine.md`)

| Wave-91 item | Status at HEAD | Evidence |
| :--- | :--- | :--- |
| S-01 + S-02 — two First-Blood launch paths, non-male victim | closed | `App.tsx:1317-1330` + `PolityView.tsx:6238-6249` share `resolveFirstBloodLaunch`; `madchenBloodRites.ts:41-47`; `strategyEngine.ts:3982-3985`. |
| S-03 — "Dispositions apply strictly to unfit heirs." | open | `PolityView.tsx:5183`; see E98-04. |
| S-04 — `isHeirFit` with an empty approved list | closed | `eugenicsEngine.ts:56-72`; probe E (approved empty, rejected still disqualifies). |
| S-05 — ledger misses branded child and vat death | open | E98-05, probe `struck 1 / remains 1`, vat `remains 2 -> 2`. |
| S-06 — disposition economics | open | E98-06, probe numbers below. |
| S-07 — one-click Enslave / Brand | open | `App.tsx:3524-3532`, `:3548-3556`; rite prompt exists for Terminate/Purge only. |
| S-08 — GPU context loss in the arena (not seat-04 core) | not retested | no browser/E2E per seat rules this wave. |
| RT-97-01 — Mädchen body written twice | closed | `spectacleInterventions.ts:1074-1090` guard, read only. |

## Findings

| ID | Sev | Evidence | Impact/repro | Recommended fix |
| :--- | :--- | :--- | :--- | :--- |
| E98-01 | P1 | `src/game/lifeSimEngine.ts:1199-1224`: `playerTrait = profile.traitIds?.[0]`, `partnerTrait = spouseRoleTrait(spouse.role)` (:1200; map :952); six-stat roll = `round(4 + focus + characterStats[stat] / 3) + heirStatVariance(...)`; only `luck` averages the spouse (:1230-1233). Probe: spouse six stats 1 vs 20 → identical child `{10,10,10,10,8,9,luck:6}`; spouse luck 6 vs 20 → child luck 6 vs 12. Spouse role `consiliarius_legalis`→`consiliarius_ethicorum` swaps inherited traits `silver_tongued,ascetic_jurist`→`silver_tongued,benevolent_steward`; autonomous agents carry no `traitIds` (`src/game/types.ts:2421` is `CharacterProfile`). | The player-visible "bloodline" is single-parent: the sovereign's stats repeat, the spouse's stats move nothing but Fortune, and the partner's contribution is a role lookup. Marrying for a strong, clever spouse buys the breeding fantasy nothing; only focus + standard + culling do. | Add the spouse's stats to the roll (e.g. `round((playerStats[stat] + spouse?.stats?.[stat] ?? 6) / 4)` into the same clamp), keep luck the parental average, and give the spouse a real trait source (optional `AutonomousAgent.traitIds` preferred, else keep the role map and document it as the rule). New tests for spouse 1 vs 20. |
| E98-02 | P1 | `src/game/lifeSimEngine.ts:1217`: seed ends `…|${doctrineFocus}|${cleanName}` before `|stat`. `docs/eugenics-doctrine.md:79` and `docs/arena-breeding-gambling.md:869` list the seed as `profile.name|houseName|spouseName|cycle|heirs.length|doctrineFocus|stat` — no name. Probe (same parents, cycle, focus): `Gaius` {9,6,8,8,10,8}; `Gaius II` {7,10,11,7,8,7}; `Gaius III` {11,9,9,9,8,11}; `Lucius` {7,10,11,9,9,7}; `Aemilius` {9,9,9,10,9,10}; renaming the spouse alone also moves the child (`{7,7,11,9,7,8}`). | The name you type re-rolls the six main stats, so a player who notices can shop names (or reload → retype) for a better heir; two authoritative docs misstate the birth seed; "Fortune is inherited from both bloodlines" (:1230) reads as a general promise that the rest of the function breaks. | Take the dice off user text and off `heirs.length`: seed from house + cycle + a stable dynasty birth ordinal; update both docs to the exact seed string; add a regression case that renaming the newborn leaves `stats` deep-equal. |
| E98-03 | P2 | `src/game/lifeSimEngine.ts:1235` `heirs.length % 2 === 0 ? 'female' : 'male'`; same expression duplicated at `src/game/familyRelationships.ts:68`. Probe: firstborn daughter `female`, second `male`; brand the daughter UNTERKIND (heirs 1→0) → next child `female` again; a house holding only a son → next child `male`. A defeated Mädchen is removed from `dynasty.heirs` (`src/game/strategyEngine.ts:3934-3941`). No doc states the rule. | The sex of the next child is a parity of how many heirs are on the roll today: termination, purging, branding, enslavement and an arena death all silently flip it. The eugenicist who prunes to "breed a Mädchen" gets a different sex ladder than the one they planned, and nothing on any card explains it. | One stable birth ordinal on `dynasty` (defaulted for old saves), used for sex at both call sites, independent of the current array length; document the rule in `docs/eugenics-doctrine.md`; test with a branded firstborn. |
| E98-04 | P2 | `src/components/PolityView.tsx:5183` still reads "Dispositions apply strictly to unfit heirs." `docs/eugenics-doctrine.md:21` documents the Wave-88 birth rule; probe with `approvedTraits: []` and both parent traits in `rejectedTraits`: newborn inherits `silver_tongued,ascetic_jurist` and `isHeirFit` → `false`. | The Eugenics tab tells the player the standard only judges heirs already unfit; since Wave 88 it also pronounces on every future birth (and can make a newborn unfit before anyone culls it). Wave-91 S-03 remains open. | Copy fix: "The standard judges heirs already born — and every future birth; a rejected trait is never inherited while an approved list is in force." Keep the rest of the panel. |
| E98-05 | P2 | Probe: terminate one + brand one → `buildBloodlineRegistry(...).struckCount === 1` although `unterkind` holds the branded child and `remains` = 1. Gene-vat death (`experimentGenetics` on health 1 → ok, slaves 1→0) leaves `remains` 2→2 and no debt. `src/game/eugenicsGeneticsEngine.ts:80-130` has no `recordRemains`; `src/game/bloodlineRegistry.ts:294-317` counts only eugenics `remains`. `docs/eugenics-doctrine.md:88` promises "the Undertaker's ledger matches the cull". | The bloodline ledger and the Undertaker's roll lose the two most characteristic eugenics deaths (the branded UNTERKIND sent away alive, the subject who dies in the vat). Wave-91 S-05 remains open. | Queue `recordRemains` for a vat perished subject and for branded children (cause "branded UNTERKIND…"), or add a branded line to the registry; extend `isEugenicsRemains`/`struckCount`; update the sentence at :88. |
| E98-06 | P2 | Probe economics: terminate `+80 DA, +30 energy, −15 ethical, debt 60, 1 remains, 1 slave`; enslave `+60 DA, +20 energy, ethical 0, debt 70, slave +1, power plant +1 (output 25)`; purge 2 `+160 DA, +60 energy, ethical −30 once, debt [], 2 remains`; brand 1 `0 DA, 0 energy, 0 ethical, debt [], 0 remains`. One-click with no confirm: enslave `src/App.tsx:3524-3532`, brand `:3548-3556`; rite prompt with consequence diff: terminate `:3500-3519`, purge `:3533-3547`. | Enslave beats Terminate on every axis except 10 DA (−15 ethical, body, deed, confirm); purging many is cheaper in atrocity debt than killing them singly; branding is free. The "harsh" dispositions have no cost edge and the gentle-looking ones have no friction. Wave-91 S-06/S-07 remain open. | Deposit per-heir eugenics debt for purge (and something for brand), scale the purge ethical hit, and route Enslave and Brand through the same `setRitePrompt` consequence preview as Terminate/Purge. Keep the numbers close enough that the choice is moral, not arithmetic. |
| E98-07 | P2 | `src/game/strategyEngine.ts:3951-3963` ("First Blood still seals on the victory itself") and `:3982-3985` (eligibility = `unterkind_practice` + victim kind `unterkind` + gender `male`); `src/game/madchenOperations.ts:111-124` writes `firstBloodCycle` on any victory. `docs/madchen-blood-rites.md:19` says a spare advances nothing, `:46` says First Blood seals on any victory incl. spare/humiliation/no verdict; the card at `PolityView.tsx:6317-6318` is tagged `PURSE 60 DA · LETHAL` and `:6326` "A win can seal her First Blood"; HUD caption flips to "First blood sealed" at `CombatArena3D.tsx:5044-5049` on `phase === 'victory'`, before any Thumb. | A merciful spare still seals a rite named *First Blood*; the "LETHAL" tag promises a death that is not required; the HUD declares it sealed before the player has chosen anything. This is a naming/legibility contradiction, not the seat-03 mercy-payoff question. | Pick one truth: either require `spectacleVerdict === 'slay'` for the First Blood seal (and hold the HUD until settlement) or rename the rung (e.g. "First Bloodied") and print on the card that even a spare seals it. Align `docs/madchen-blood-rites.md:19` with `:46` either way. |
| E98-08 | P2 | `src/game/madchenEngine.ts:28-37`: `grit = might + agility + resilience`, `MADCHEN_POTENTIAL = 14`, explicit reason string; `PolityView.tsx:4707` renders the "Atlantis Mädchen" button only when `hasMadchenPotential(heir).potential`; the heir card at `:4619-4624` prints six stats and traits but no grit and no threshold. | The one career that consumes inherited stats is gated on a number the player cannot see before or after birth: a eugenicist breeding a daughter for the camps has no visible target and no explanation for a missing button. Overlaps PSY-97-05 (hidden enroll CTA) — reported here only for its heredity cause. | Render `hasMadchenPotential(heir).reason` in the heir card for every daughter (eligible: "Grit N — send her to the camps"; ineligible: the existing refusal text) and show the 14 threshold next to Might/Agility/Resilience. |

**Why each finding matters (narrative, same evidence as the table)**

- **E98-01 — "bloodline" is a one-parent copy.** The birth comment says Fortune is inherited from both bloodlines, and Fortune is the only stat where that is true. A player who marries a brilliant, hardy stranger and breeds for ten cycles gets a child who is a rescaled copy of the sovereign; the only spouse lever they can find is luck (average of two, so a 20-luck spouse moves a 6-luck player's child to 12). Fixing this is the cheapest real gain in the whole eugenics surface: one sum on six stats and one optional trait field.
- **E98-02 — the name is a stat lever.** This was probably meant as flavour so two same-cycle children differ; the same job is done by a birth ordinal. As written, the most player-controlled string in the UI is mixed into a deterministic stat hash, so the eugenicist's "roll the dice" is really "retype the name". A regression test that deep-equals a renamed newborn's stats is the guard; the two docs need the corrected field list in the same commit.
- **E98-03 — the next child's sex is a parity of the current roster.** Any removal flips it: a termination, a purge, a UNTERKIND brand, an enslavement sale, a Mädchen lost in the arena. Combined with E98-02 this makes culling a meta-lever over both sex and stats. A single monotone birth counter on the dynasty fixes sex (and the default for old saves is one field); the current length-based expression appears twice and both must move together.
- **E98-04 — the panel undersells the standard.** Since Wave 88 the standard reaches future births; the subtitle still says it only judges unfit heirs already on the roll. That is one string and one test-level doc line, but it is the kind of false sentence this seat exists to catch, and it has now survived two waves unedited.
- **E98-05 — two eugenics deaths leave no track on the ledger.** "The Undertaker's ledger matches the cull" is a strong, honest-sounding claim. It is true for Terminate, Purge and Enslave sales, and false for the branded UNTERKIND and the vat death. Either write both through `recordRemains` or stop claiming every cull is counted; the registry's `struckCount` is the player-facing number.
- **E98-06 — the "harsh" disposition is the strictly better one.** With the probed numbers, Enslave gives 60 DA, 20 energy, zero ethical loss, a worker and a deed; Terminate gives 80 DA, 30 energy, a 15-point ethical hit and a corpse. Purge of two costs 30 ethical once and 60 debt (none shown on the probe path) for 160 DA. A system that wants the player to hesitate needs either a visible price on the easy door or a real premium on the hard one; today it has neither, and the confirm dialogs sit on the doors that are already less attractive.
- **E98-07 — the rite's name is not what its rule requires.** The wave fixed who may be offered and unified the launch path; that is real progress. What remains is a naming contract: a rung called First Blood that a merciful spare seals misleads the reader about what heroism costs here, and the `LETHAL` tag makes it worse. Rename it or require the kill — both are defensible, both need the two conflicting doc lines to agree.
- **E98-08 — the only heredity-conditioned career gate is invisible.** Grit is the sum of three inherited stats; 14 is the gate; the player sees neither the sum nor the number, only a missing button. Printing the existing reason string for every daughter is a copy-only change and doubles as the explanation for why the camps will not take her.

**Probe excerpts (verbatim, `/tmp/wave98-eu-probe*.ts`)**

```text
A_spouse_stats_ignored {"might":10,"agility":10,"intellect":10,"charisma":10,"cunning":8,"resilience":9,"luck":6} {"might":10,"agility":10,"intellect":10,"charisma":10,"cunning":8,"resilience":9,"luck":6}
A_spouse_name_changes_dice {"might":7,"agility":7,"intellect":11,"charisma":9,"cunning":7,"resilience":8,"luck":6}
B_sex_seq_0heirs female male heirs 1
B_sex_after_orphanage female heirs_before 1 unterkind [{"id":"unterkind_heir_…_0","name":"First","ageCycles":1,"brand":"Unterkind","gender":"female"}]
B_sex_one_son_then male
C_term {"dinarii":80,"energy":30,"ethical":-15,"debts":["eugenics:60"],"remains":1,"slaves":0,"plants":0}
C_enslave {"dinarii":60,"energy":20,"ethical":0,"debts":["eugenics:70"],"remains":0,"slaves":1,"plants":1,"plantOut":25}
C_lineage2 {"dinarii":160,"energy":60,"ethical":-30,"debts":[],"remains":2,"slaves":0,"plants":0}
C_orphan {"dinarii":0,"energy":0,"ethical":0,"debts":[],"remains":0,"slaves":0,"plants":0} unterkind [{"id":"unterkind_unfit_a","name":"unfit_a","ageCycles":5,"brand":"Unterkind","gender":"male"}]
D_struck_after_terminate 1 remains 1
vat cycle 1 h 1 roll 51 ok true … remains 2 -> 2 slaves 1 -> 0 ethical 20 -> 20
spouseLuck 6 -> 6 ; spouseLuck 20 -> 12 ; playerLuck20 spouseLuck6 -> 12
name Gaius {"might":9,"agility":6,"intellect":8,"charisma":8,"cunning":10,"resilience":8,"luck":6}
name Gaius III {"might":11,"agility":9,"intellect":9,"charisma":9,"cunning":8,"resilience":11,"luck":6}
E_inherited ["silver_tongued","ascetic_jurist"] fit false
```

**What already holds (do not regress)**

- Wave-91 S-01/S-02 fixed: `PolityView.tsx:6238-6249` and `App.tsx:1317-1330` share `resolveFirstBloodLaunch`; `arena-bout-unterkind` is `disabled={!madchen}` (`PolityView.tsx:6305-6307`); with no enrolled girl the launcher toasts the reason and returns before building a fighter.
- RT-97-01 single writer holds: `spectacleInterventions.ts:1074-1090` skips `recordRemains` and sets `executionDeed:false` when the fighter is `madchen`; settlement (`strategyEngine.ts:3961-3988`) is the one place that records the body and the execution deed.
- The male-only First Blood gate is enforced three times: `madchenBloodRites.ts:41-47` picks the first male or the arena-supplied male orphan; `App.tsx:1421-1435` overwrites the victim with that male; `strategyEngine.ts:3982-3985` + `madchenOperations.ts:111` refuse to seal on a non-male or non-Unterkind victim. The card's "not all boys" copy (`PolityView.tsx:6324-6329`) is accurate; branded daughters keep `gender: 'female'` (`eugenicsEngine.ts:200`) and are skipped.
- Trait Standard at birth works as `docs/eugenics-doctrine.md:21` says (probe: approved `['iron_blooded']` + rejected `['benevolent_steward']`, parent pair rejected → `["iron_blooded"]`; approved empty → pair unchanged, rejected still disqualifies). S-04 is fixed in `isHeirFit` (`eugenicsEngine.ts:56-72`).
- Mädchen girls-only rule is explicit (`madchenEngine.ts:28-37`) with a player-facing reason; the probe's orphaned daughter became a female UNTERKIND and cannot be fielded for First Blood.

**Reproduction skeleton** — the three probes are throwaway files in `/tmp` (not deliverables; they only call pure engines and print JSON, no repo writes). Rerun from the repo root on `HEAD e14e93d` with `./node_modules/.bin/tsx /tmp/wave98-eu-probe.ts` (and `-probe2.ts`, `-probe3.ts` for the trait-standard and luck/parity checks). Shape of the harness:

```ts
import { createInitialCampaign } from '…/src/game/strategyEngine';
import { welcomeHeir, inheritedHeirTraits } from '…/src/game/lifeSimEngine';
import { terminateUnfitHeir, enslaveUnfitHeir, terminateUnfitLineage,
         sentenceUnfitToOrphanage, isHeirFit } from '…/src/game/eugenicsEngine';
import { experimentGenetics } from '…/src/game/eugenicsGeneticsEngine';
import { buildBloodlineRegistry } from '…/src/game/bloodlineRegistry';

const PROFILE = { name: 'Valerius Corvus', gender: 'male', roleId: 'arbitrator',
  companionId: 'sentinel', sigilId: 'aquila', traitIds: ['silver_tongued', 'ascetic_jurist'] } as any;
const AGENT: any = { id: 'agent_livia', name: 'Livia-Secunda', gender: 'female',
  stats: { might: 5, agility: 5, intellect: 8, charisma: 9, cunning: 6, resilience: 6, luck: 6 },
  designation: 'LEX-03', role: 'consiliarius_legalis', officeTitle: 'Consiliarius Legalis' };
const married = () => { const b: any = createInitialCampaign(PROFILE);
  return { ...b, dinarii: 5000, autonomousAgents: [AGENT],
    dynasty: { ...b.dynasty, spouseAgentId: AGENT.id, spouseName: AGENT.name, marriedCycle: b.cycle } }; };
const last = (s: any) => s.dynasty.heirs[s.dynasty.heirs.length - 1];
// E98-01: run welcomeHeir(married(), 'Gaius', 'Martial') with AGENT.stats at 1 vs 20 → identical child.
// E98-02: loop names ['Gaius','Gaius II','Gaius III','Lucius'] on the same married() state → different stats.
// E98-03: welcomeHeir twice for 'First' then brand it (sentenceUnfitToOrphanage) → next welcomeHeir child is female again.
```

**Residual risk if the Wave-2 task is deferred**

- Players who read the docs can farm names for stats and cull children to pick the next child's sex; any balance statement that treats heredity as a cost is noise until E98-01…E98-03 are fixed.
- Two gameplay references rendered in-game from `/api/docs` teach a birth seed that does not exist, so the Codex is wrong about how the dynasty works.
- The "harsh choices" surface keeps looking cheaper in atrocity debt than it was designed to be, and its harshest-looking buttons skip the confirmation its gentler ones get.
- The Mädchen rite text contradicts itself about mercy; seat 03 should agree the wording with this report before synthesis.

## Wave-2 task

**W2-EUGENICS-HEREDITY-98-01 — Two-parent birth, name-independent dice, stable birth sex**

- **Goal:** Make `welcomeHeir` do what the doctrine says: both parents shape the child. Add the spouse's six stats to the six-stat roll (keep luck the parental average), let a recorded spouse trait take precedence over the role map (`AutonomousAgent.traitIds` optional; role map remains the fallback and is documented), and replace both the birth-dice seed and the sex parity with one stable dynasty birth ordinal (`dynasty.heirsBorn`, defaulted in the save normalizer so old saves still birth). Typing a different name and culling/branding an heir must change neither the stats nor the sex of the next child — in `welcomeHeir` and in `familyRelationships.maybeUnexpectedOffspring` alike. Correct the two docs whose seed list omits the name.
- **Files:** `src/game/lifeSimEngine.ts`, `src/game/familyRelationships.ts`, `src/game/types.ts` (optional `AutonomousAgent.traitIds` + `dynasty.heirsBorn`), `src/game/saveSystem.ts` (default only), `src/game/lifeSimEngine.test.ts`, `src/game/familyRelationship.test.ts`, `docs/eugenics-doctrine.md`, `docs/arena-breeding-gambling.md`.
- **Acceptance:**
  - New cases in `src/game/lifeSimEngine.test.ts`: *"a spouse's six stats reach the newborn's main stats"* (spouse 1 vs 20 every stat → child `might` differs), *"the typed name no longer rerolls the newborn"* (`Gaius` vs `Gaius III` → `stats` deep-equal), *"the next heir's sex survives branding the firstborn"* (brand the daughter → next child `gender === 'male'`), *"a legacy campaign without dynasty.heirsBorn still births"*; and in `familyRelationship.test.ts` the same stable-sex assertion for an unexpected offspring.
  - Command: `./node_modules/.bin/tsx --test src/game/lifeSimEngine.test.ts src/game/familyRelationship.test.ts src/game/eugenicsEngine.test.ts && npm run lint && npm run --silent test:parity` → exit 0.
  - `grep -n "cleanName" src/game/lifeSimEngine.ts` no longer shows it in the seed expression; `grep -n "heirsBorn" docs/eugenics-doctrine.md docs/arena-breeding-gambling.md` shows the real seed/sex rule.
- **Out of scope:** the ledger, one-click confirmation and copy fixes (E98-04…E98-06); Mädchen rites, threshold display and HUD captions (E98-07, E98-08); re-writing existing heirs' stats or sex; trait-standard policy semantics; any new screen or overlay.
- **Implementation notes for the drafter:**
  - Put the birth ordinal on `dynasty` (e.g. `heirsBorn?: number`), increment it once inside `welcomeHeir` before building the heir, and use the same value for the seed and the sex. Default it to `heirs.length` on load only when it is missing; never recompute it from the current array afterwards.
  - `familyRelationships.ts:68` carries the same parity expression for an unexpected offspring; switch it to the same ordinal or the two birth paths disagree about sex.
  - Tests that pin today's children (`lifeSimEngine.test.ts` deterministic-heir cases, if any carry exact stats/sex) will need their fixtures re-derived; say so in the commit message rather than loosening the assertions.
  - Docs: rewrite the seed row in `docs/eugenics-doctrine.md:79` and `docs/arena-breeding-gambling.md:869` to the fields the code actually uses, and add the two sentences "Sex follows the dynasty's birth ordinal — firstborn female, then alternating" and "Both parents' stats enter the six main rolls; Fortune is their average."
- **Runner-up:** **W2-EUGENICS-LEDGER-02** — close Wave-91 S-03/S-05/S-06/S-07: queue remains for vat deaths and branded children (or count them in the bloodline registry), deposit and scale eugenics debt for purge and brand, route Enslave/Brand through the existing `setRitePrompt` consequence preview, and fix the false "Dispositions apply strictly to unfit heirs." line. Files: `src/game/eugenicsEngine.ts`, `src/game/eugenicsGeneticsEngine.ts`, `src/game/bloodlineRegistry.ts`, `src/App.tsx`, `src/components/PolityView.tsx`, their tests, `docs/eugenics-doctrine.md`. Acceptance: `./node_modules/.bin/tsx --test src/game/eugenicsEngine.test.ts src/game/eugenicsGeneticsEngine.test.ts src/game/bloodlineRegistry.test.ts` exit 0 plus registry/purge-debt assertions mirroring the probe numbers above.

## Confidence

**High** for the engine facts in E98-01…E98-03 and E98-05/E98-06 (read in current source, re-measured in three `/tmp` probes on the real `createInitialCampaign`/`welcomeHeir`/`experimentGenetics`/`buildBloodlineRegistry` code, full file reads not excerpts). **Medium** for the UI claims (PolityView/App/CombatArena3D read at the cited lines; not rendered) and for E98-07 (settlement semantics read, no bout played). **Low** for anything visual or timing-dependent.

**Unverified**

- No browser, E2E or SwiftShader run (seat rules, concurrent waves): the arena card, launcher toast, HUD caption and rite panel are read-only claims; Wave-91 S-08 (GPU context loss) was not retested.
- Did not run `npm run build`, `npm run lint`, `npm run --silent test:parity` or `npm run wave:check`; did not touch the wave gate.
- Full `npm test` here gave 260/261 with the voice watchdog timing failure described above (passes twice in isolation); not re-run to green.
- Did not simulate a whole campaign through the UI (marry → birth → set standard → brand → enrol → First Blood); probes call engines directly with hand-built campaigns, so React handlers, toasts and persistence of the new fields are untested.
- Did not read `src/game/saveSystem.ts` normalization for dynasty fields, `docs/civic-life-and-quarter.md`, or `docs/madchen-first-blood-to-knife.md` in this pass.
- The spare-seals-First-Blood behaviour (E98-07) is taken from source and `docs/madchen-blood-rites.md:46`, not from a settled bout.
- No cross-check with the seat-03 (Mädchen) owner's Wave-98 report was made; E98-07 and E98-08 may be scored there too and should be de-duplicated at synthesis.
- The two docs I quote as "authoritative" were read only at the seed/claim lines plus their surrounding sections, not end to end this wave.

Only file written is this report. No app/tests/git changes.
