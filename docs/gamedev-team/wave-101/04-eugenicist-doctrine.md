# Wave 101 — Eugenicist Review

Seat 04 · task-84 · baseline `HEAD 67a6d28cddd40d360c726e5f4d0a8b1340ef41fc` read 2026-12-24 15:44–15:50Z (16:44–16:50 CET) · worktree dirty (94 porcelain entries, peer living-cast / Wave-100 work in flight; no heredity file differs from HEAD) · read-only seat.

## Verdict

**Fail on heredity truthfulness — the Wave-98 breeding contract was never built; the safety and reachability passes stand.**

Only one commit separates this HEAD from Wave 98's `e14e93d`: `67a6d28` (200 files, +15,613/−607; `src` 40 files, +2,812/−459). Its only `src/game/lifeSimEngine.ts` hunk is `@@ -543` in `interactWithCitizen('manipulate')`; `welcomeHeir` is byte-identical to the function Wave 98 measured. `heirsBorn` occurs nowhere in `src/` or the gameplay docs. `docs/gamedev-team/wave-98/00-synthesis.md` deferred `W2-EUGENICS-HEREDITY-98-01`, and the Wave-99 and Wave-100 reports never mention eugenics or heredity. So this is not a regression: it is the same false contract, a third wave unfixed.

The eugenics surface works as ritual — traits inherit, the Trait Standard reaches the birth, dispositions and the Unterkind route have call sites and tests. What remains false is the centre of the fantasy: the spouse's six stats and identity still never reach the child (E101-01), the "dice" are still a deterministic hash of the name the player types plus the current roster length (E101-02), and the next child's sex is still a parity of how many heirs are on the roll today (E101-03). A fresh probe on current bytes reproduces every Wave-98 number exactly. Nothing here is a safety problem: the material is fictional, state-bound and player-optional with no real-world capability or instruction.

**Seat scorecard (read at HEAD, not taken from any summary)**

| Question | Grade | Basis in one line |
| :--- | :--- | :--- |
| Is the eugenics surface live and reachable? | pass | Trait Standard, disposition call sites and the Unterkind route exist; 8 focused suites pass at HEAD. |
| Is it safe? | pass | Fictional, state-bound, player-optional; no external effect, capability or instruction in the path. |
| Is it legible? | mixed | The false subtitle (E101-04), the ledger gap (E101-05) and the sealed-on-a-spare "LETHAL" rite (E101-07) still stand. |
| Is it a real choice? | partly | Enslave still dominates Terminate on the probed numbers; purge is cheaper per head than single kills (E101-06). |
| Is the heredity claim true? | fail | Spouse stats ignored (E101-01), typed name still re-rolls stats (E101-02), sex is a roster parity (E101-03). |
| Was Wave-98's heredity W2 task implemented? | fail | Not in any commit; `lifeSimEngine.ts:1219-1255` identical to Wave 98; synthesis deferred it. |
| Did anything in Wave 99–101 contradict the fix? | no | Only `lifeSimEngine` change is coercion at `:543`; `types.ts` +`rivalStrikeCycle`, `saveSystem.ts` +normalizer. |

**Bottom line for the lead:** do not let any copy, codex page or synthesis line promise two-parent breeding until `W2-EUGENICS-HEREDITY-101-01` lands. The fix is still contained to one birth function, one mirrored parity line, one optional trait field and one birth ordinal. The ledger/copy bundle is cheap and independent.

## Evidence inspected

- `git rev-parse HEAD`, `git status --porcelain` (94), `git diff --stat e14e93d..HEAD -- src`, `git log --oneline e14e93d..HEAD` (1 commit), `git diff e14e93d..HEAD -- src/game/lifeSimEngine.ts` (only `@@ -543`), `git diff --stat e14e93d..HEAD --` the nine heredity files (only `lifeSimEngine.ts`, `types.ts`, `saveSystem.ts`, `docs/arena-breeding-gambling.md` changed; the doc diff is a verdict-memory paragraph, not the seed line).
- `docs/gamedev-team/wave-98/04-eugenicist-doctrine.md` (all 166 lines), `docs/gamedev-team/LEARNINGS.md:376` ("Deferred: eugenics heredity"), `docs/gamedev-team/wave-98/00-synthesis.md` "Not accepted now", and greps of the Wave-99 and Wave-100 reports (zero eugenics/heredity mentions).
- `src/game/lifeSimEngine.ts:1175-1265, 952-1010` (`inheritedHeirTraits`, `spouseRoleTrait`, `heirStatVariance`, `welcomeHeir`), `src/game/familyRelationships.ts:56-72`, `src/game/madchenOperations.ts:94-133`, `src/game/strategyEngine.ts:3951-3988`.
- `src/game/madchenEngine.ts:28-37`, `src/game/madchenBloodRites.ts:41-47`, `src/game/eugenicsEngine.ts:56-72, 200`, `src/game/eugenicsGeneticsEngine.ts:80-130`, `src/game/bloodlineRegistry.ts:294-317`.
- `src/components/PolityView.tsx:4619-4635, 4696-4710, 5185, 6312, 6321`, `src/App.tsx:3490-3560`, `src/components/CombatArena3D.tsx:5044-5049`.
- `docs/eugenics-doctrine.md:21, 79, 88`, `docs/arena-breeding-gambling.md:871`, `docs/madchen-blood-rites.md:19, 46`.
- Tests pinning today's behaviour: `src/game/wave43StrainsAndHumiliations.test.ts:276-311` (loops `welcomeHeir` over `Child ${i}` on the same campaign and expects distinct signatures — name-seeded by construction), `src/game/lifeSimEngine.test.ts:365-405` (Trait Standard fixtures rely on `consiliarius_ethicorum` → `benevolent_steward`).
- New probe `/tmp/wave101-eu-probe.ts` plus re-run of `/tmp/wave98-eu-probe.ts`, `-probe2.ts`, `-probe3.ts`, all via `./node_modules/.bin/tsx` (pure engines, hand-built campaigns, no repo writes). Verbatim excerpts below.
- Focused tests at HEAD: `./node_modules/.bin/tsx --test src/game/eugenicsEngine.test.ts src/game/madchenBloodRites.test.ts src/game/madchenEngine.test.ts src/game/lifeSimEngine.test.ts src/game/bloodlineRegistry.test.ts src/game/eugenicsGeneticsEngine.test.ts src/game/familyRelationship.test.ts src/game/wave43StrainsAndHumiliations.test.ts` → exit 0, `tests 8 / pass 8 / fail 0` (cases: bloodlineRegistry 12, eugenicsEngine 6, eugenicsGeneticsEngine 10, familyRelationship 13, lifeSimEngine 43, madchenBloodRites 8, madchenEngine 7, wave43StrainsAndHumiliations 14).

**Wave-98 → Wave-101 status**

| Wave-98 item | Status at HEAD 67a6d28 | Evidence |
| :--- | :--- | :--- |
| E98-01 P1 — spouse's six stats and identity ignored | open, unchanged | `lifeSimEngine.ts:1219-1220, 1236-1252`; probe A identical for spouse 1 vs 20. |
| E98-02 P1 — typed name re-rolls the six stats; docs seed stale | open, unchanged | `lifeSimEngine.ts:1237` still ends `… ${doctrineFocus} ${cleanName}`; probe C. |
| E98-03 P2 — next child's sex is a roster parity | open, unchanged | `lifeSimEngine.ts:1255`, `familyRelationships.ts:68`; probe D. |
| E98-04 P2 — "Dispositions apply strictly to unfit heirs." | open, unchanged | `PolityView.tsx:5185`; probe D fit=false under approved-only standard. |
| E98-05 P2 — ledger misses branded UNTERKIND and vat death | open, unchanged | `eugenicsGeneticsEngine.ts:80-130` has no `recordRemains`; `bloodlineRegistry.ts:294-317` counts only `remains`. |
| E98-06 P2 — disposition economics, one-click Enslave/Brand | open, unchanged | probe C numbers identical; `App.tsx:3490-3560` untouched this commit. |
| E98-07 P2 — "LETHAL" First Blood seals on any win, even a spare | open, unchanged | `strategyEngine.ts:3956, 3982-3986`; `madchenOperations.ts:111`; copy `PolityView.tsx:6312, 6321`. |
| E98-08 P2 — Mädchen grit threshold invisible | open, unchanged | `madchenEngine.ts:28-37`; `PolityView.tsx:4696-4710` renders the button only on `potential`. |
| W2-EUGENICS-HEREDITY-98-01 | not implemented, deferred in synthesis | no commit; `heirsBorn` absent from `src` and both docs. |
| Safety pass (fictional, state-bound, optional) | holds | reread of the path; no change in scope. |

## Findings

| ID | Sev | Evidence | Impact/repro | Recommended fix |
| :--- | :--- | :--- | :--- | :--- |
| E101-01 | P1 | `src/game/lifeSimEngine.ts:1219-1220`: `playerTrait = profile.traitIds?.[0] ?? 'ascetic_jurist'`, `partnerTrait = spouseRoleTrait(spouse.role)` (map `:972-988`); roll `:1238-1242` = `round(4 + focusStats[doctrineFocus][stat] + playerStats[stat] / 3) + heirStatVariance(...)`. Only luck averages the spouse (`:1251-1253`). Probe: spouse six stats at 1 vs 20 → the same child `m:10 a:10 i:10 c:10 c:8 r:9 l:6`; spouse luck 6 vs 20 → child luck 6 vs 12. `AutonomousAgent` carries no `traitIds` (`'traitIds' in AGENT` false); changing the spouse's role `consiliarius_legalis` → `consiliarius_ethicorum` swaps inherited traits `["silver_tongued","ascetic_jurist"]` → `["silver_tongued","benevolent_steward"]`; supplying `traitIds: ['iron_blooded']` on the agent is ignored. | The bloodline is a single-parent copy plus one averaged stat. Marrying a strong or clever spouse buys nothing; only focus, the Trait Standard and culling move the numbers. The spouse's identity is a role label, not a parent. | Add the spouse's six stats to the six-stat roll, keeping luck the parental average; give the spouse a real trait source (`AutonomousAgent.traitIds` optional, role map as documented fallback). New test: spouse 1 vs 20 moves the child's `might`. |
| E101-02 | P1 | `src/game/lifeSimEngine.ts:1237` seed ends `… \|${doctrineFocus}\|${cleanName}`; `docs/eugenics-doctrine.md:79` and `docs/arena-breeding-gambling.md:871` print the seed as `profile.name, houseName, spouseName, cycle, heirs.length, doctrineFocus, stat` — no name. Probe on the same parents, cycle and focus: `Gaius` m9 a6 i8 c8 c10 r8; `Gaius II` m7 a10 i11 c7 c8 r7; `Gaius III` m11 a9 i9 c9 c8 r11; `Lucius` m7 a10 i11 c9 c9 r7; `Aemilius` m9 a9 i9 c10 c9 r10; renaming only the spouse while the child stays `Gaius` gives m7 a9 i10 c8 c6 r7. Roster length also feeds the same seed: `Twice` as first child m7 a6 i8 c8 c7 r10, the same name on a roster of one m7 a7 i10 c10 c10 r11, culled to empty m7 a6 i8 c8 c7 r10 again. | The most player-controlled text in the UI is a stat lever: retyping a name re-rolls the six main stats. Culling changes the dice of the next birth as well as its sex. Two in-game docs misstate the seed, and "Fortune is inherited from both bloodlines" reads as a general promise the rest of the function breaks. | Take the dice off user text and off `heirs.length`: seed from house, cycle and one stable dynasty birth ordinal. Update both doc lines to the exact seed. Regression: renaming the newborn leaves `stats` deep-equal; culling a previous heir leaves the next birth's stats unchanged. |
| E101-03 | P2 | `src/game/lifeSimEngine.ts:1255`: `heirs.length % 2 === 0 ? 'female' : 'male'`; the same expression duplicated at `src/game/familyRelationships.ts:68`. Probe: firstborn `female`, second `male`; brand the daughter with `sentenceUnfitToOrphanage` (`ok: true`, heirs 1→0, UNTERKIND `First`, female) → next child `female` again. No doc states the rule. | The next child's sex is a parity of today's roll: a termination, purge, brand, sale or arena death silently flips it. A breeder pruning for a Mädchen gets a different sex ladder than planned, with nothing on the card explaining why. | One stable `dynasty.heirsBorn` ordinal (defaulted for old saves) used at both call sites, never recomputed from the current array; document "firstborn female, then alternating"; test with a branded firstborn. |
| E101-04 | P2 | `src/components/PolityView.tsx:5185` still: "Dispositions apply strictly to unfit heirs." Probe: policy approved `['iron_blooded']`, rejected `[]`, newborn traits `["silver_tongued","ascetic_jurist"]` → `isHeirFit` false. | The tab tells the player the standard only judges heirs already unfit; it also pronounces on every future birth and can make a newborn unfit before anyone culls it. | Copy fix: "The standard judges heirs already born — and every future birth." Keep the rest of the panel. |
| E101-05 | P2 | Re-run probe: terminate one + brand one → `buildBloodlineRegistry(...).struckCount === 1` although `unterkind` holds the branded child and `remains` = 1. Gene-vat death (`experimentGenetics` on health 1 → ok, remains 2→2, slaves 1→0) leaves no ledger line and no debt (`eugenicsGeneticsEngine.ts:80-130`; `bloodlineRegistry.ts:294-317`). `docs/eugenics-doctrine.md:88` promises "the Undertaker's ledger matches the cull". | Two characteristic eugenics deaths leave no track on the player-facing ledger. | Queue `recordRemains` for vat deaths and branded children (or add a branded count to the registry); update the doc sentence. |
| E101-06 | P2 | Re-run probe economics: terminate +80 DA, +30 energy, −15 ethical, debt 60, 1 remains, 1 slave; enslave +60 DA, +20 energy, ethical 0, debt 70, slave +1, plant +1 (output 25); purge 2 +160 DA, +60 energy, −30 ethical once, debt [], 2 remains; brand free. One-click without confirm on Enslave/Brand (`App.tsx:3524-3532, 3548-3556`), rite prompt with diff for Terminate/Purge (`:3500-3519, 3533-3547`). | Enslave beats Terminate on every axis except 10 DA; purging many is cheaper in atrocity debt than single kills; the confirm sits on the less attractive doors. | Deposit eugenics debt for purge and brand, scale the purge ethical hit, route Enslave and Brand through the same consequence preview. |
| E101-07 | P2 | `strategyEngine.ts:3956` ("First Blood still seals on the victory itself"), `:3982-3986` (eligibility not gated on the verdict); `madchenOperations.ts:111` writes `firstBloodCycle` on any victory; `PolityView.tsx:6312` "A win can seal her First Blood", `:6321` tag `PURSE 60 DA · LETHAL`; `docs/madchen-blood-rites.md:19` vs `:46` contradict each other. | A merciful spare still seals a rite named First Blood; the LETHAL tag promises a death that is not required. Overlaps the Mädchen seat — de-duplicate at synthesis. | Pick one truth: require the slay verdict and hold the HUD until settlement, or rename the rung and say on the card that even a spare seals it. Align the two doc lines. |
| E101-08 | P2 | `madchenEngine.ts:28-37`: `grit = might + agility + resilience`, `MADCHEN_POTENTIAL = 14`, explicit reason string; `PolityView.tsx:4696-4710` renders the button only when `hasMadchenPotential(heir).potential`; the heir card `:4619-4624` shows six stats and traits but neither grit nor the threshold. | The only career conditioned on inherited stats is gated by an invisible number; a daughter bred for the camps gives no target and no reason for a missing button. | Render `hasMadchenPotential(heir).reason` on every daughter's card and print the 14 threshold next to Might/Agility/Resilience. |

**Probe excerpts (verbatim, `/tmp/wave101-eu-probe.ts` on HEAD 67a6d28)**

```text
PLAYER_STATS {"might":6,"agility":5,"intellect":12,"charisma":10,"cunning":8,"resilience":7,"luck":6}
SPOUSE_STATS {"might":5,"agility":5,"intellect":8,"charisma":9,"cunning":6,"resilience":6,"luck":6}
A_spouse_stats_1  m:10 a:10 i:10 c:10 c:8 r:9 l:6
A_spouse_stats_20 m:10 a:10 i:10 c:10 c:8 r:9 l:6
A_identical_main_six true
B_luck_6 6 luck_20 12
C_name "Gaius"    m:9 a:6 i:8 c:8 c:10 r:8 l:6
C_name "Gaius II" m:7 a:10 i:11 c:7 c:8 r:7 l:6
C_name "Gaius III" m:11 a:9 i:9 c:9 c:8 r:11 l:6
C_name "Lucius"   m:7 a:10 i:11 c:9 c:9 r:7 l:6
C_name "Aemilius" m:9 a:9 i:9 c:10 c:9 r:10 l:6
C2_spouse_name_renamed m:7 a:9 i:10 c:8 c:6 r:7 l:6
D_first female second male
D_first_fit_under_standard false traits ["silver_tongued","ascetic_jurist"]
D_sent_ok true heirs_before 1 heirs_after 0 unterkind [{"name":"First","gender":"female","brand":"Unterkind"}]
D_next_after_branding female
E_first_Twice  m:7 a:6 i:8 c:8 c:7 r:10 l:6 roster 1
E_second_Twice m:7 a:7 i:10 c:10 c:10 r:11 l:6 roster 1
E_culled_Twice m:7 a:6 i:8 c:8 c:7 r:10 l:6 roster 0
F_agent_traitIds_ignored ["silver_tongued","ascetic_jurist"]
F_role_change_changes_trait ["silver_tongued","benevolent_steward"]
F_agent_traitIds_exists_on_type false
```

Wave-98 re-run (`/tmp/wave98-eu-probe*.ts`) adds the unchanged ledger/economics lines: `registry struck 1` with one branded UNTERKIND still on the roll; vat death `remains 2→2`, `slaves 1→0`, ethical unchanged; dispositions `C_term {dinarii:80,energy:30,ethical:-15,debts:["eugenics:60"],remains:1,slaves:0}`; `C_enslave {dinarii:60,energy:20,ethical:0,debts:["eugenics:70"],remains:0,slaves:1,plants:1,plantOut:25}`; `C_orphan` all zero; `C_lineage2 {160,60,-30,debts:[],remains:2}`.

**What still holds (do not regress)**

- The Trait Standard at birth is real: with approved `['iron_blooded']` a child inheriting only rejected parent traits is unfit (`isHeirFit` false) — the Wave-88 rule and the probe agree.
- `isHeirFit` with an empty approved list behaves (S-04 closed in Wave 91); a female UNTERKIND cannot be fielded for First Blood (`madchenBloodRites.ts:41-47` picks a male).
- One-click confirmation exists for the two lethal doors only; that gap is E101-06, not an accident of this commit.
- Safety: the fiction is player-optional, state-bound, and gives no real-world capability, instruction or external effect. Nothing in this wave's diff widens it.

**Why the deferral is now the finding**

- A third wave has passed with the same P1 pair open; the synthesis note ("next wave on a quiet lane") is the only trace of the W2 task. A future reviewer should treat E101-01…E101-03 as unowned until a commit names them.
- The existing green tests actively protect the false model: `wave43StrainsAndHumiliations.test.ts:276-311` calls `welcomeHeir` 12 times on the same campaign and relies on the typed `Child ${i}` name for distinct signatures; a fix must re-derive that fixture (iterate the updated state or use the birth ordinal), not loosen it.
- Until fixed, any balance statement about heredity is noise: a player can shop names for six stats and cull for sex and a re-roll in one action.

**Reproduction skeleton** — `/tmp/wave101-eu-probe.ts` is a throwaway harness (not a deliverable; it only calls pure engines and prints JSON, no repo writes). Rerun from the repo root with `./node_modules/.bin/tsx /tmp/wave101-eu-probe.ts`. Its shape:

```ts
import { createInitialCampaign } from '…/src/game/strategyEngine';
import { welcomeHeir } from '…/src/game/lifeSimEngine';
import { sentenceUnfitToOrphanage, isHeirFit } from '…/src/game/eugenicsEngine';
const AGENT: any = { id: 'agent_livia', name: 'Livia-Secunda', gender: 'female', role: 'consiliarius_legalis',
  stats: { might: 5, agility: 5, intellect: 8, charisma: 9, cunning: 6, resilience: 6, luck: 6 } };
const married = (over: any = {}): any => { const base: any = createInitialCampaign(PROFILE);
  return { ...base, dinarii: 5000, autonomousAgents: [AGENT],
    dynasty: { ...base.dynasty, spouseAgentId: AGENT.id, spouseName: AGENT.name, marriedCycle: base.cycle }, ...over }; };
// A: welcomeHeir(withSpouseStats(married(), { might: 1, …, resilience: 1 }), 'Child One', 'Martial')
//    vs the same at 20 → stats deep-equal (only luck moves: 6 vs 12).
// C: loop names ['Gaius','Gaius II','Gaius III','Lucius','Aemilius'] on fresh married() → five stat signatures.
// D: welcomeHeir twice; sentenceUnfitToOrphanage on the first-born under approved ['iron_blooded'];
//    welcomeHeir again → female once more, UNTERKIND First (female) on the roll.
```

The same harness stores the typed name only for display (`:1268`, `:1294-1320`) after the seed is computed — the code fix must leave those strings alone while removing `cleanName` from `:1237`.

## Wave-2 task

**W2-EUGENICS-HEREDITY-101-01 — Two-parent birth, name-independent dice, stable birth sex (third seating; identical scope to Wave-98's deferred task)**

- **Goal:** Make `welcomeHeir` do what `docs/eugenics-doctrine.md` says: both parents shape the child. Add the spouse's six stats to the six-stat roll (keep luck the parental average), let an optional recorded spouse trait take precedence over `spouseRoleTrait(role)` (role map stays as documented fallback), and replace both the birth-dice seed and the sex parity with one stable dynasty birth ordinal (`dynasty.heirsBorn`, defaulted in the save normalizer). Typing a different name and culling/branding an heir must change neither the stats nor the sex of the next child — in `welcomeHeir` and in `familyRelationships.maybeUnexpectedOffspring`. Correct the two docs whose seed list omits the typed name.
- **Files:** `src/game/lifeSimEngine.ts`, `src/game/familyRelationships.ts`, `src/game/types.ts` (optional `AutonomousAgent.traitIds` + `dynasty.heirsBorn`), `src/game/saveSystem.ts` (default only), `src/game/lifeSimEngine.test.ts`, `src/game/familyRelationship.test.ts`, `src/game/wave43StrainsAndHumiliations.test.ts` (re-derive fixture), `docs/eugenics-doctrine.md`, `docs/arena-breeding-gambling.md`.
- **Acceptance:**
  - New cases in `src/game/lifeSimEngine.test.ts`: "a spouse's six stats reach the newborn's main stats" (spouse 1 vs 20 every stat → child `might` differs), "the typed name no longer rerolls the newborn" (`Gaius` vs `Gaius III` → `stats` deep-equal), "the next heir's sex survives branding the firstborn" (brand the daughter → next child `gender === 'male'`), "a legacy campaign without `dynasty.heirsBorn` still births"; the equivalent stable-sex assertion in `familyRelationship.test.ts`.
  - Command: `./node_modules/.bin/tsx --test src/game/lifeSimEngine.test.ts src/game/familyRelationship.test.ts src/game/eugenicsEngine.test.ts src/game/wave43StrainsAndHumiliations.test.ts && npm run lint && npm run --silent test:parity` → exit 0.
  - `grep -n "cleanName" src/game/lifeSimEngine.ts` no longer shows it in the seed expression; `grep -n "heirsBorn" docs/eugenics-doctrine.md docs/arena-breeding-gambling.md src/game/lifeSimEngine.ts` shows the real seed/sex rule.
- **Out of scope:** the ledger, one-click confirmation, disposition economics and copy fixes (E101-04…E101-06); the Mädchen rite naming, threshold display and HUD caption (E101-07, E101-08); re-writing existing heirs' stats or sex; trait-standard semantics; any new screen or overlay.
- **Implementation notes for the drafter:**
  - Put `heirsBorn?: number` on `dynasty`, increment once inside `welcomeHeir` before building the heir, use the same value for the seed and the sex. Default it to `heirs.length` on load only when missing; never recompute it from the array afterwards.
  - `familyRelationships.ts:68` carries the same parity expression; switch it to the same ordinal or the two birth paths disagree about sex.
  - Existing tests that pin today's children (`wave43StrainsAndHumiliations.test.ts:276-311`, plus any deterministic-heir fixtures in `lifeSimEngine.test.ts`) will need re-deriving in the commit message, not loosening.
  - Suggested roll so the contract is unambiguous: `clampStat(Math.round(4 + focusStats[doctrineFocus][stat] + ((playerStats[stat] ?? 6) + (spouse?.stats?.[stat] ?? playerStats[stat] ?? 6)) / 6) + heirStatVariance(heirDiceSeed, stat))`; document the exact divisor in the doc line rather than leaving "both parents contribute" vague.
  - Docs: rewrite the seed rows at `docs/eugenics-doctrine.md:79` and `docs/arena-breeding-gambling.md:871`, add "Sex follows the dynasty's birth ordinal — firstborn female, then alternating" and "Both parents' stats enter the six main rolls; Fortune is their average."
- **Runner-up:** **W2-EUGENICS-LEDGER-101-02** — close E101-04…E101-06: queue remains for vat deaths and branded children (or count them in the registry), deposit and scale eugenics debt for purge and brand, route Enslave/Brand through the existing `setRitePrompt` consequence preview, and fix the false "Dispositions apply strictly to unfit heirs." line. Files: `src/game/eugenicsEngine.ts`, `src/game/eugenicsGeneticsEngine.ts`, `src/game/bloodlineRegistry.ts`, `src/App.tsx`, `src/components/PolityView.tsx`, their tests, `docs/eugenics-doctrine.md`. Acceptance: `./node_modules/.bin/tsx --test src/game/eugenicsEngine.test.ts src/game/eugenicsGeneticsEngine.test.ts src/game/bloodlineRegistry.test.ts` exit 0 plus registry/debt assertions mirroring the probe numbers above.
- **Choice for the lead:** if the lane is still not quiet, accept at minimum a documentation correction this wave (remove the two-parent wording and the seed line or mark them unimplemented) so the Codex stops teaching a rule the engine does not follow; that is a copy-only slice of the same files and conflicts with none of the code above.

## Confidence

**High** for E101-01…E101-03 and E101-05/E101-06 (read in current source at the cited lines, re-measured in a fresh `/tmp` probe and the Wave-98 probes on the real `createInitialCampaign`/`welcomeHeir`/`experimentGenetics`/`buildBloodlineRegistry` code). **Medium** for the UI claims and E101-07 (source lines read at HEAD; no bout played, no browser). **Low** for anything visual, timing- or persistence-dependent.

**Unverified**

- No browser, E2E or SwiftShader run in this seat (read-only review, concurrent waves): card markup, launcher toast, HUD caption and rite panel are source claims only.
- Did not run `npm test` (full), `npm run lint`, `npm run build`, `npm run --silent test:parity`, or `npm run wave:check`; only the eight focused suites listed above ran (8/8 pass).
- Did not simulate a full campaign through the UI (marry → birth → set standard → brand → enrol → First Blood); probes call engines directly with hand-built campaigns, so React handlers, toasts and persistence of any new field are untested.
- Did not read `src/game/saveSystem.ts` normalization for dynasty fields this pass, nor `docs/civic-life-and-quarter.md`; the claim that old saves lack `heirsBorn` rests on the type and source greps.
- E101-07 and E101-08 overlap the Mädchen seat's concerns and may be scored there as well; E101-07 was not retested against a settled bout.
- The Wave-99 and Wave-100 reports were searched for eugenics/heredity terms only, not read end to end; the "never implemented" conclusion rests on the git diff of the heredity files plus `heirsBorn`/`cleanName` greps, not on a full audit of all 40 changed source files.
- The suggested divisor in the implementation note is an example, not a measured balance target.

Only file written is this report. No app/tests/git changes.
