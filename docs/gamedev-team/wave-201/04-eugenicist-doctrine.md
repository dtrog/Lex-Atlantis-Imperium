# Wave 201 — Eugenicist Review

Seat 04 · review-only · read at HEAD `2ba39527e07f25e052c2d1b8aedccfdc5d053f32` (Wave 200 close, 2026-12-26).
The worktree is already dirty in `doctrine/*.md` (peer streams); nothing reverted, edited or committed by this seat.

## Verdict

**Conditional pass — the heredity engine is now faithful and safe; two visible surfaces still misstate the doctrine.**

Wave-98's three heredity findings are all closed in the current tree:

- The spouse's six stats now reach the newborn.
- The birth dice are keyed by a stable birth ordinal instead of the typed name.
- The next child's sex follows that ordinal instead of the roster length.

I re-measured each on the real engine. A spouse with six stats at 1 vs 20 moves the child's `might` 8→11; `Gaius` vs `Gaius III` on identical parents produce byte-identical `stats`; the firstborn is a daughter at ordinal 1 and the second a son at ordinal 2. The Trait Standard reaches the birth through `inheritedHeirTraits`; every disposition (`terminateUnfitHeir`, `enslaveUnfitHeir`, `terminateUnfitLineage`, `sentenceUnfitToOrphanage`) refuses a Concilium-sealed Junge and returns the same state object; and `bloodlineRegistry` is a pure, defensive projection that never writes and never throws on corrupt saves.

What remains is display and documentation fidelity, not safety. The in-game Codex still prints a stale birth-dice seed formula (`doctrine/arena-breeding-gambling.md:767` names `heirs.length`, which Wave 102 replaced with `birthOrdinal`, and omits `spouseAgentId`/`spouse.role`). And the Bloodline Ledger labels a sealed Junge `FIT` although the Trait Standard's own panel renders him `SEALED` and `listUnfitHeirs` excludes him.

Nothing here is unsafe: the dark material stays fictional, state-bound and player-optional, with no real-world capability, instruction or external effect anywhere in the path.

**Grade: B.** Faithful and safe in the engine; not yet truthful at the two render/doc edges a player actually reads.
A fourth, inherited gap is re-confirmed but not re-litigated: a subject who dies in the gene-vat still writes no Libitinarius record (EU-201-04, the open Wave-98 E98-05).

**Seat scorecard (read at HEAD, not taken from a summary).**

| Question | Grade | Basis in one line |
| :--- | :--- | :--- |
| Is the heredity surface live and reachable? | pass | `welcomeHeir` + `inheritedHeirTraits` in `lifeSimEngine.ts`; dispositions and the ledger have call sites and tests. |
| Is it legible to the player? | mixed | Trait Standard panel and ledger are clear, but the Codex seed is wrong (EU-201-01) and a sealed boy reads FIT (EU-201-02). |
| Is it safe? | pass | Fictional, state-bound, player-optional; defensive arrays, NaN guards, no crash on corrupt saves. |
| Is the heredity claim true? | pass | Two-parent stats, name-independent dice, ordinal sex — all re-measured this wave. |
| Did Wave-98's heredity fixes hold? | pass | E98-01/E98-02/E98-03 closed and pinned by tests; only the E98-02 doc half survives. |

## Evidence inspected

- `git rev-parse HEAD` → `2ba39527e07f25e052c2d1b8aedccfdc5d053f32` (`docs: close Wave 200`).
- `git status --short` → `doctrine/*.md` modified by peer streams; no report/source written by this seat.
- Read end-to-end: `src/game/eugenicsEngine.ts` (240 lines), `src/game/eugenicsGeneticsEngine.ts` (129), `src/game/jungenEugenicsGuard.test.ts` (198), `src/game/bloodlineRegistry.ts` (469), `doctrine/eugenics-doctrine.md`.
- Read the heredity slice of `src/game/lifeSimEngine.ts`: `heirStatVariance` 1185–1196, `inheritedHeirTraits` 1208–1225, `nextHeirBirthOrdinal`/`heirGenderForOrdinal` 1230–1244, `welcomeHeir` 1260–1400, `designateHeir` 1452–1465.
- Read the Wave-98 reference: `docs/gamedev-team/wave-98/04-eugenicist-doctrine.md` (findings E98-01…E98-08) and `docs/gamedev-team/wave-98/00-synthesis.md` (W2-EUGENICS-HEREDITY-98-01 deferred to a quiet lane).
- Executed: `./node_modules/.bin/tsx --test src/game/eugenicsEngine.test.ts src/game/eugenicsGeneticsEngine.test.ts src/game/jungenEugenicsGuard.test.ts src/game/bloodlineRegistry.test.ts src/game/inbreeding.test.ts` → **exit 0**, `tests 5 / pass 5 / fail 0` (6+10+8+12+3 = 39 cases).
- Executed probe A (two-parent stats, `createInitialCampaign` + `welcomeHeir`, no repo writes): spouse six stats 1 vs 20 → child `might` `8` vs `11`.
- Executed probe B (name independence): `Gaius` vs `Gaius III` on the same parents → `stats` deep-equal `true`.
- Executed probe C (stable sex): firstborn `gender female, birthOrdinal 1`; second `male, birthOrdinal 2`.
- Executed probe D (sealed-Junge ledger): after `enrollInJungen`, `sealed= true`, `isHeirFit= true`, `listUnfitHeirs= []`.
- Grep anchors gathered: `src/game/eugenicsEngine.ts:68`, `src/game/eugenicsEngine.ts:46`, `src/game/lifeSimEngine.ts:1216`, `src/game/lifeSimEngine.ts:1281-1282`, `src/game/bloodlineRegistry.ts:200-203`, `doctrine/arena-breeding-gambling.md:767`.
- Confirmed all five doctrine lore images exist at full res: `src/assets/images/lore_eugenicist.jpg`, `lore_genetics_lab.jpg`, `lore_organic_plants.jpg`, `lore_faith.jpg`, `lore_breeding_ledger.jpg` (all present, 506–543 KB).
- Read the five heredity cases in `src/game/lifeSimEngine.test.ts:370-465`: approved parent trait kept, rejected trait replaced by the first approved trait, first-approved substitution, approved kept beside a neutral trait, and the inactive-standard pair unchanged.
- Read `src/game/heirBirthPreview.test.ts` and `src/game/wave43StrainsAndHumiliations.test.ts:259-303` (dice determinism and the name-independence pin).
- Read `doctrine/pets-and-beasts.md:111` (the operating-theatre heredity note for cross-breeding) and `doctrine/arena-breeding-gambling.md` §II (beast breeding, where the stale seed at 767 lives).

**Scope boundary.** Beast breeding and inbreeding (`src/game/beastArenaEngine.ts`, `src/game/beastLabEngine.ts`, `src/game/inbreeding.test.ts`) and the `breeder` arena-calling (`src/game/arenaCallings.ts`) belong to the arena/beastmaster seats and the arena-breeding-gambling doctrine, not the human heredity this seat owns. I ran `inbreeding.test.ts` only to confirm it stays green alongside the eugenics suite; EU-201-01 cites the arena doc's seed sentence solely because it documents the human `welcomeHeir` dice.


Verbatim probe output (probe D, the ledger mislabel):

```text
enroll.ok= true sealed= true isHeirFit= true
listUnfitHeirs= []
LEDGER heir rows: [{"name":"heir_junge","traits":["Benevolent Steward"],"fit":true}]
```

Verbatim probe output (probes A–C, the closed Wave-98 heredity fixes):

```text
spouseWeak.might= 8 spouseStrong.might= 11
nameGaius.might= 9 nameGaiusIII.might= 9 equal= true
firstborn.gender= female birthOrdinal= 1
second.gender= male birthOrdinal= 2
```

**Wave-98 → Wave-201 heredity status.**

| Wave-98 finding | Status at HEAD | Evidence |
| :--- | :--- | :--- |
| E98-01 — spouse stats ignored | closed | `welcomeHeir` rolls `(playerStats + spouse.stats)/6`; probe `8→11`. |
| E98-02 — typed name re-rolls stats | closed (engine) / doc open | `heirDiceSeed` keyed by `birthOrdinal`; `doctrine/arena-breeding-gambling.md:767` still prints `heirs.length`. |
| E98-03 — sex is roster parity | closed | `heirGenderForOrdinal`; `heirBirthPreview.test.ts:117`; probe `female,1 / male,2`. |

## Findings

| ID | Sev | Evidence | Impact / repro | Recommended fix |
| :--- | :--- | :--- | :--- | :--- |
| EU-201-01 | P1 | `doctrine/arena-breeding-gambling.md:767` prints the birth dice as an FNV-1a hash of `profile.name\|houseName\|spouseName\|cycle\|heirs.length\|doctrineFocus\|stat`. The code at `src/game/lifeSimEngine.ts:1281-1282` builds `heirDiceSeed = profile.name\|houseName\|spouseAgentId\|spouseName\|spouse.role\|cycle\|birthOrdinal\|doctrineFocus`, then `heirStatVariance(seed, stat)` appends `:stat`. | The in-game Codex teaches a seed that no longer exists: `heirs.length` was replaced by `birthOrdinal` (Wave 102) and the doc omits `spouseAgentId`/`spouse.role`. A player following the printed formula cannot reproduce a child's stats. This is the surviving half of Wave-98 E98-02 — the code was fixed, the doc was not. | Rewrite the seed row to the exact fields (name, house, spouseAgentId, spouseName, spouse.role, cycle, birthOrdinal, doctrineFocus, stat); delete `heirs.length`; add an `arenaDocParity.test.ts` pin asserting the doc contains `birthOrdinal` and not `heirs.length`. |
| EU-201-02 | P2 | `src/game/eugenicsEngine.ts:68` returns `true` from `isHeirFit` when `isJungenSealed(heir)`; `src/game/bloodlineRegistry.ts:200-203` (`collectHeirs`) calls `isHeirFit` with no sealed check and defaults `fit=true`. Probe D above: a sealed Junge carrying the rejected `benevolent_steward` is rendered `fit:true`. | The Bloodline Ledger shows a Concilium-sealed Junge as `FIT · Benevolent Steward`, while the Trait Standard panel (`PolityView.tsx`, `data-testid="heir-trait-sealed"`) correctly shows `SEALED — Concilium Umbrae` and `listUnfitHeirs` excludes him. Contradicts the Wave-124 invariant the guard test itself states — "never UNFIT and never FIT". Display-only (no state write; dispositions still refuse), so P2 not P0. | In `collectHeirs`, import `isJungenSealed` and render a third verdict (`SEALED`) — or skip the row with a sealed annotation — so the ledger never prints `FIT` for a sealed Junge. Extend `bloodlineRegistry.test.ts` with a sealed-Junge row. |
| EU-201-03 | P2 | `src/game/lifeSimEngine.ts:1216` returns the parent pair unchanged when `approved.length === 0`, before any rejected-filter; pinned by `lifeSimEngine.test.ts` ("an active Trait Standard with no approved traits leaves the parent-trait pair unchanged" — both parent traits rejected → both inherited). | The doctrine (`doctrine/eugenics-doctrine.md:16`) says "Rejected traits disqualify; approved traits guide inheritance" — the blanket reading is that a rejected trait is never inherited, but with no approved trait in force the rejected pair passes and the newborn is then born UNFIT. The code comment calls it "historical parent-pair behaviour", but the doctrine never states that fallback. No crash, no state leak; a copy-fidelity gap. | Add one doctrine sentence: "with no approved trait set, the historical parent-pair is kept and the newborn is judged UNFIT if it carries a rejected trait"; or filter rejected traits even when approved is empty. |
| EU-201-04 | P2 | `src/game/eugenicsGeneticsEngine.ts:127` records only a `recordDeed` when a gene-vat experiment perishes — no `recordRemains`, and the subject is filtered out of `slaves`. `doctrine/eugenics-doctrine.md:18` promises "Every cull or lineage purge queues its dead directly to the Libitinarius." `bloodlineRegistry.struckCount` counts only causes naming "trait standard"/"eugenic", so the vat death is invisible there too. | A subject who dies in the vat leaves no Undertaker/Libitinarius record and is not struck from the Bloodline Ledger roll, so a characteristic eugenics death never reaches the ledger the doctrine says matches the cull. This is Wave-98 E98-05, still open. | In the `perished` branch of `experimentGenetics`, call `recordRemains` with a cause like "perished in the gene-vat"; extend `isEugenicsRemains`/`struckCount` to count it. No new save field. |

**Doctrine ↔ engine cross-check (faithfulness).**

- §I Selection & Trait Standard — "marks heirs fit or unfit and shapes which traits pass to newborns" → `isHeirFit` (`src/game/eugenicsEngine.ts:65`) + `inheritedHeirTraits` (`src/game/lifeSimEngine.ts:1208`). Faithful in the main path (EU-201-03 is the one corner the doctrine does not state).
- §I Phrenology — "Feeble … Common … Promising … Superior … Exemplar; foreign stock prized" → `phrenologyGrade` / `isForeignSlave` (`src/game/eugenicsGeneticsEngine.ts:16-30`). Faithful; the 60/50/40/30 cutoffs match the five grades.
- §I Genetic Refinement — "gene-vats … fatal mutation on weakened stock … Legion, Venator, Oracle strains" → `experimentGenetics` (mutation roll under health 45) + `officePractices` strain imprint. Faithful; the vat-death ledger gap is EU-201-04.
- §I — "Designating or crowning an unfit heir requires explicit defiance of the standard" → UI `confirmLabel: 'Confirm UNFIT designation'` / `'Confirm UNFIT ascension'` (`PolityView.tsx`, pinned by `src/game/eugenicsEngine.test.ts`). Faithful at the UI, not in `designateHeir` (engine accepts any heir by design; the law `successor_appointment` is the defiance).

**What already holds (do not regress).**

- Two-parent stats: `welcomeHeir` rolls `4 + focusStats[doctrineFocus][stat] + (playerStats[stat] + spouse.stats[stat]) / 6` plus `heirStatVariance` — measured 8→11 when the spouse's six stats go 1→20.
- Name-independent dice: `heirDiceSeed` is keyed by `birthOrdinal` (no `cleanName`); `src/game/wave43StrainsAndHumiliations.test.ts:303` states "Wave 102 — birth dice are name-independent (keyed by birthOrdinal)".
- Stable birth sex: `heirGenderForOrdinal`; `src/game/heirBirthPreview.test.ts:117` asserts the old `campaign.dynasty.heirs.length % 2 === 0 ? 'female' : 'male'` parity is gone from the source.
- Defensive `isHeirFit` (`src/game/eugenicsEngine.ts:65-72`): a missing trait array is treated as carrying no traits; an empty approved list returns true; rejected traits still disqualify.
- `phrenologyGrade` (`src/game/eugenicsGeneticsEngine.ts:16-34`) guards per-field NaN with a neutral-6 fallback; `experimentGenetics` caps splice tier at 3 and honours the one-practice-per-cycle lock.
- `bloodlineRegistry` is a pure defensive projection (try/catch, clamps, row caps, no writes).
- Every disposition refuses a sealed Junge and returns the same campaign object (proven by `jungenEugenicsGuard.test.ts`).

**Why each finding matters.**

- **EU-201-01** is the exact "false sentence this seat exists to catch": a rendered, deterministic formula a player could try to reproduce, and it has survived the Wave-98 fix because only the engine was changed. Docs are gameplay; a wrong seed string in the Codex is misinformation, not a typo in a comment.
- **EU-201-02** is a genuine new discovery, not inherited: the Wave-124 seal guard was added to `isHeirFit` and the disposition paths but never to the read-only ledger that also calls `isHeirFit`. The ledger therefore prints the one verdict the doctrine says it must never print for a sealed boy.
- **EU-201-03** is a corner the code deliberately documents but the doctrine does not; the player reading only the doctrine expects the standard to scrub rejected traits at birth, and it does not while the approved list is empty.
- **EU-201-04** is inherited from Wave-98 (E98-05) and re-confirmed here by reading the current `experimentGenetics`: a vat death still writes no Libitinarius record, so the doctrine's own ledger promise is false for the most on-brand eugenics death.

## Wave-2 task

**W2-EUGENICS-DOCTRINE-SEED-201 — correct the in-game birth-dice seed, with a parity pin**

- **Goal.** Make the rendered Codex state the birth-dice formula the code actually runs, and pin it so a future seed change cannot silently drift the doc again. This closes the surviving half of Wave-98 E98-02.
- **Files.** `doctrine/arena-breeding-gambling.md` (the `heirs.length` seed sentence at 767), `src/game/arenaDocParity.test.ts` (or `src/game/docParityRegistry.ts` plus its CASES) for the regression pin. No engine change.
- **Acceptance.** `grep -n "birthOrdinal" doctrine/arena-breeding-gambling.md` shows the corrected seed fields; `grep -n "heirs.length" doctrine/arena-breeding-gambling.md` no longer matches the seed sentence; the seed sentence lists `profile.name|houseName|spouseAgentId|spouseName|spouse.role|cycle|birthOrdinal|doctrineFocus|stat` in order; `./node_modules/.bin/tsx --test src/game/arenaDocParity.test.ts` exit 0 with the new assertion; `npm run lint` exit 0.
- **Out of scope.** Any change to `lifeSimEngine.ts` seed/sex/stats logic, `bloodlineRegistry.ts`, save shape, dispositions, new screens/overlays, and the other doctrine paragraphs.
- **Implementation notes.** The seed sentence is one paragraph; rewrite only the quoted field list, keep "clamped 3–12" and "luck (Fortune) remains the parental average" as-is. The parity pin should assert the doc names `birthOrdinal` and does not name `heirs.length` in the same sentence, mirroring the `heirBirthPreview.test.ts` approach.
- **Runner-up — W2-EUGENICS-LEDGER-SEALED-201.** In `src/game/bloodlineRegistry.ts` (`collectHeirs`, the verdict type, and `heirLedgerLine`) render a sealed Junge as `SEALED` instead of `FIT`; add a `bloodlineRegistry.test.ts` case. Acceptance: the sealed-Junge probe returns a `SEALED` verdict and the ledger never prints `FIT` for him; `./node_modules/.bin/tsx --test src/game/bloodlineRegistry.test.ts src/game/jungenEugenicsGuard.test.ts` exit 0.

**Residual risk if deferred.**

- A player who reads the Codex seed is taught a formula that cannot reproduce the dice.
- A player who inspects the Bloodline Ledger is told a sealed boy is FIT, directly against the seal the game otherwise upholds.
- Both are read surfaces, so the gameplay cost is trust, not state — but they are the two places the heredity doctrine is most visible.
- EU-201-04 means the Bloodline Ledger's "struck from the roll" count under-reports by one every time the vats kill a subject.

## Confidence

**High** for the engine facts: heredity is two-parent and name/roster-independent (measured in probes on the real `createInitialCampaign`/`welcomeHeir` code), the five focused test files exit 0 (39 cases), and the sealed-Junge ledger verdict was reproduced in a probe.

**Medium** for the two doc claims (`doctrine/arena-breeding-gambling.md:767` and the doctrine sentence) — read at the cited lines, not rendered in a browser.

**Low** for any visual or timing-dependent surface.

**Unverified:**

- No browser, E2E or SwiftShader run (seat rules).
- No `npm run build`, `npm run lint`, `npm test` (full fleet) or `npm run --silent test:parity`.
- Did not run `wave:check`.
- Did not simulate a full marry→birth→standard→brand→enrol→First-Blood campaign through the UI (probes call engines directly).
- Did not re-verify `saveSystem` normalisation for `dynasty.heirsBorn` beyond the `nextHeirBirthOrdinal` fallback read.

Read-only review; no app/tests/git changes — only file written is this report.