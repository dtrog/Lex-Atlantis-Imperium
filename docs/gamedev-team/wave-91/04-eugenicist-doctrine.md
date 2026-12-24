# Wave 91 — Eugenicist Review

- **Seat:** 04 — Eugenicist · **Wave:** 91 · **Read at:** 2026-12-24 01:02 CET (Europe/Brussels)
- **HEAD read:** `3817920` = `38179203d3f20be6d6b57b0c241f13b90b62723a` (`2026-12-24 00:54:01 +0100`, *feat: add acta diurna, arena trials, ascetic engine…*)
- **Working tree at read:** other seats mid-write — ` M .agents/skills/lex-gamedev-team/SKILL.md`, ` M docs/gamedev-team/README.md`, ` M scripts/gamedev-wave.mjs`, ` M src/game/gamedevWaveGate.test.ts`, `?? docs/gamedev-team/wave-91/`. No `wave-91/04-eugenicist-doctrine.md` existed before this write.
- **This seat made no app, test, or git change.**

## Verdict

**Conditional pass — the heredity/breeding doctrine is real, wired and mostly honest, but its flagship staging verb on the Arena is not.** The Trait Standard genuinely reaches births (`lifeSimEngine.ts:1104-1133`), the Officina Generis ledger is live (`ImperiumWorld3DView.tsx:9278-9335`), and the four-blood ladder, the male-Unterkind First Blood rule and the `Mädchen` mission gate are implemented inside the engine (`madchenBloodRites.ts`, `strategyEngine.ts:3875-3888`, `madchenOperations.ts:180-210`).

However the Arena card *"Ludi Unterkind — the Mädchen's First Blood"* is enabled by **any** Unterkind even when no Mädchen exists: one click then fields **the player's own branded child as the player's fighter** against a "Mädchen Cadet" and a Retiarius — the exact inverse of the doctrine the same card prints. That is reproduced at engine level below (S-01).

The user's "First Blood CRASHES" report is **not** an engine failure: a six-bout First Blood simulation completes cleanly (S-08), while the published proof itself is six separate browsers because a second WebGL arena in one Chrome loses its GPU channel. Grade: **conditional pass** — accept the doctrine; fix W2-MADCHEN-FIRSTBLOOD-01 before calling the card canon.

## Evidence inspected

- **Eugenics engine:** `src/game/eugenicsEngine.ts:1-215` read in full — `chooseEugenicsTraits` :41, `isHeirFit` :56, `terminateUnfitHeir` :81, `enslaveUnfitHeir` :112, `terminateUnfitLineage` :160, `sentenceUnfitToOrphanage` :189.
- **Gene-vat:** `src/game/eugenicsGeneticsEngine.ts:1-129` read in full — perished branch :93-107, message :123-125, deed :127.
- **Heredity:** `src/game/lifeSimEngine.ts:1104-1133` (`inheritedHeirTraits`), `:1135-1180` (`welcomeHeir`), `:1288-1320` (designate/ascend).
- **Ledger:** `src/game/bloodlineRegistry.ts:99-118, 293-337, 389-396`; `src/game/financeEngine.ts:121, 129-148`.
- **Mädchen:** `src/game/madchenBloodRites.ts` full; `src/game/madchenEngine.ts` full; `src/game/madchenOperations.ts:180-210`.
- **Settlement:** `src/game/strategyEngine.ts:3826-4010` (madchen branch, generic ridicule-bout branch); `src/game/combatEngine.ts:1000-1032, 1209-1250, 1600-1825`.
- **UI:** `src/components/PolityView.tsx:4630-4644, 5171-5246, 6201-6318`; `src/components/MadchenOperationsPanel.tsx:1-182`; `src/App.tsx:1290-1340, 3471-3560, 3678-3690`.
- **World:** `src/components/ImperiumWorld3DView.tsx:1349-1382, 3015, 3284-3285, 8002, 9278-9335`; `src/components/CombatArena3D.tsx:4376-4392`.
- **Docs:** `docs/eugenics-doctrine.md:1-169` — "Birth rule (Wave 88)" at :21, §IV.2 at :60-62; `docs/madchen-blood-rites.md:1-75` — proof limits :65-67; `docs/gamedev-team/wave-87/04-eugenicist-doctrine.md` — EU-01…EU-08 revisited; `docs/gamedev-team/LEARNINGS.md:174, 201`.
- **Tests read (not run this seat):** `src/game/lifeSimEngine.test.ts:422-527`; `src/game/madchenBloodRites.test.ts`; `src/game/eugenicsEngine.test.ts`; `src/game/bloodlineRegistry.test.ts`.
- **Commands actually run (read-only):** `git rev-parse HEAD`; `git status --short`; `git log -1 --format='%h %ci %s'`; `wc -l`; the `grep`/`sed` reads listed above.
- **Sim 1 — `/tmp/w91-sim.ts` (not in repo):** fresh `createInitialCampaign`; one enrolled female heir with `madchen.enrolled: true`; `unterkind: [{ id:'u1', gender:'male' }]`; 6× `createCombatEncounter` → `applySubjectPsychologyToEncounter` → `startArenaShow` → `advanceArenaShow(50)` → verdict → `buildCombatOutcome` → `applyCombatOutcome`.
- **Sim 1 result:** no exception; steps 415/415/415/366/366/342; enemy HP 0 each; Mädchen HP 12→21→27; bloods completed 1,2,2,3,3,4; bloodlust 22,30,38,46,54,62; `graduated: true`; `firstBloodCycle: 1`; briefing "…Mädchen · Elite — four drills, four bloods, one blade."
- **Sim 2 — `/tmp/w91-sim2.ts`:** same with `unterkind: []` (arena-supplied "Unterkind Orphan") — identical results, no exception.
- **Sim 3 — `/tmp/w91-sim3.ts` (S-01 repro):** created with one Unterkind `u1` "Branded Boy" and no Mädchen; `spectatorBout = { category:'unterkind_practice', fighter:{ kind:'unterkind', id:'u1', name:'Branded Boy' } }`. Printed `units ally_bout_u1:player:Branded Boy:24/7 | enemy_bout_madchen:enemy:Mädchen Cadet:40/14 | enemy_bout_retiarius:enemy:Retiarius Trident-Master:44/13`; after 97 `advanceArenaShow(50)` steps: `phase defeat`, ally HP 0, Mädchen Cadet 34, Retiarius 44. **No throw** — the composition is simply wrong.
- **Fresh-campaign baseline (tsx read):** 0 heirs, no spouse, `eugenicsPolicy` inactive, `unterkind` undefined; all 10 foreign nations `regulatorAlive: true`. So S-01 needs a branded child first and a happy-path test misses it.
- **Not run this seat:** full `npm test` (lead baseline 2,544 pass), `npm run lint`, any browser/WebGL/E2E, `tests/e2e/madchen-blood-rites.mjs`, screenshots, live 3D scene.

## Findings

Summary table; per-finding evidence and fixes follow below.

| ID | Sev | One-line claim | Evidence anchor |
| :--- | :---: | :--- | :--- |
| S-01 | **P1** | First Blood card fields your own Unterkind vs a Mädchen Cadet when no Mädchen is enrolled | `PolityView.tsx:6293-6318` · `App.tsx:1303-1322` · sim 3 |
| S-02 | P2 | Arena CTA silently prefers a graduated daughter; second daughter only reachable from Domus | `App.tsx:1303-1305` · `PolityView.tsx:6206-6208` |
| S-03 | P2 | Eugenics tab says the Standard applies "strictly to unfit heirs" but Wave 88 made it shape births | `PolityView.tsx:5174` vs `lifeSimEngine.ts:1104-1133` |
| S-04 | P2 | An approved-empty Standard shapes no birth yet can judge the newborn UNFIT | `lifeSimEngine.ts:1126-1131` · `lifeSimEngine.test.ts:512-527` |
| S-05 | P2 | Officina Generis ledger misses vat deaths (no remain) and orphanage-branded children | `eugenicsGeneticsEngine.ts:93-107` · `bloodlineRegistry.ts:294-317` |
| S-06 | P2 | Mass lineage purge deposits no atrocity debt; single termination deposits 60, enslavement 70 | `eugenicsEngine.ts:100, 150` vs `:160-186` |
| S-07 | P2 | "Brand & Send to Orphanage" commits on one click with no confirm/preview | `App.tsx:3525-3531` · `eugenicsEngine.ts:189-215` |
| S-08 | **P1** cross-ref | User crash not in game logic; proof is one fresh browser per bout after GPU-channel loss | sim 1/2 · `docs/madchen-blood-rites.md:65-67` |

### Finding details

#### S-01 — the Arena's "Mädchen's First Blood" card can field your own branded son
- **Evidence:** `PolityView.tsx:6293-6295` `disabled={!unterkind && !madchen}`; `:6318` footer "Fighter: none — enrol a Mädchen or sentence an unfit heir"; `App.tsx:1303-1322` falls through to `fighter={kind:'unterkind'}`; `combatEngine.ts:1209-1233` default enemies are "Mädchen Cadet" plus "Retiarius Trident-Master"; `:1789-1825` `boutStats.unterkind_practice` = 24 HP / attack 7 on the **player** side. Measured sim 3.
- **Impact / repro:** Doctrine inverted. Brand one unfit heir (or have a prior Unterkind) and enrol no daughter: the card is enabled while its own footer says "Fighter: none", and clicking it sends your branded son (24/7) as *your* fighter. 97 steps → defeat. No `victim`, no First Blood credit; the generic defeat branch (`strategyEngine.ts` ~:4010) then removes the child and queues the body. Reachable without any Mädchen.
- **Fix:** `disabled={!madchen}`; in `launchSpectatorBout('unterkind_practice')` return `false` + toast unless an **enrolled** Mädchen resolved; never pass a `kind:'unterkind'` fighter for that category; replace footer with "Fighter: none — enrol a daughter in the Atlantis Mädchen"; test the no-Mädchen case.

#### S-02 — the Arena cannot pick the second daughter
- **Evidence:** `App.tsx:1303-1305` and `PolityView.tsx:6206-6208`: `find(graduated) ?? find(enrolled)` with no chooser; Domus (`MadchenOperationsPanel.tsx:120-170`) addresses each girl by `heir.id`.
- **Impact / repro:** With two enrolled daughters — one Elite, one still on First Blood — the Arena card always fields and names the Elite; the other's rite can only advance from the Domus panel.
- **Fix:** prefer the least-advanced enrolled Mädchen (not graduated, fewest bloods) or add a chooser; always print the chosen name; test two-enrolled.

#### S-03 — the Eugenics tab tells a pre-Wave-88 story about the Standard
- **Evidence:** `PolityView.tsx:5174` "Dispositions apply strictly to unfit heirs." contradicts `lifeSimEngine.ts:1104-1133` and `docs/eugenics-doctrine.md:21`; `PolityView.tsx:4636` labels the result "Inherited Traits" with no marker for a substituted trait. Grep: no other in-game copy explains the birth rule.
- **Impact / repro:** The 3D ledger and codex describe the birth rule; the only in-game Eugenics subtitle says the opposite scope. A player who pets the standard expects a kill list and gets changed newborns (a trait neither parent has) labelled "Inherited Traits".
- **Fix:** change :5174 to a birth-rule sentence; mark substituted traits on the heir card; one source assertion for the copy.

#### S-04 — approved-empty Standard is judged but does not shape a birth
- **Evidence:** `lifeSimEngine.ts:1114-1133`: with `approved=[]` (or every approved trait also rejected) `usableApproved` is empty and the early return keeps the parent pair unchanged; `lifeSimEngine.test.ts:512-527` locks this. `isHeirFit` still judges the newborn unfit for lacking an approved trait.
- **Impact / repro:** A policy `approved: []`, `rejected: [parent traits]` shapes no birth but can brand the newborn UNFIT — unlocking Terminate / Enslave / Orphanage. Self-consistent only in code, not legible in the ledger.
- **Fix:** either decide "no usable approved trait → no birth substitution" on the heir card, or substitute the first non-rejected trait; document in `eugenics-doctrine.md` §I; test both.

#### S-05 — the Officina Generis ledger under-counts eugenics deaths
- **Evidence:** `eugenicsGeneticsEngine.ts:93-107` filters a perished slave with **no** `recordRemains`; `bloodlineRegistry.ts:294-298` counts only causes containing `trait standard`/`eugenic`; `:314-317` struckCount; `:393-394` "N struck from the roll"; no `unterkind`/`orphan` reference in `bloodlineRegistry.ts`.
- **Impact / repro:** A subject who dies in the gene-vat has no body and is not "struck"; an heir Branded & Sent to Orphanage vanishes from `dynasty.heirs` and the ledger with `struckCount` unchanged — and those branded children are precisely the First Blood supply. Wave-87 EU-06 is still open.
- **Fix:** `recordRemains({ name, kind:'other', cause:'perished in the gene-vat', location:'the Officina Generis' })` before filtering; count it in the ledger; add one "Branded to the orphanage: n" line; tests.

#### S-06 — the mass cull costs the household's memory nothing
- **Evidence:** `eugenicsEngine.ts:100` `depositAtrocityDebt(…,'eugenics',60,…)` per single termination and `:150` (70) per enslavement; `terminateUnfitLineage` `:160-186` records deed + remains but never calls `depositAtrocityDebt`.
- **Impact / repro:** The `atrocityDebt` register — the one that says the bloodline remembers — is charged for one child but not for purging every unfit heir. Doing it one by one costs more than the purge.
- **Fix:** deposit per purged heir (or one scaled deposit, e.g. 60×n) in `terminateUnfitLineage`, or state why not; test `atrocityDebt` grows for purge.

#### S-07 — "Brand & Send to Orphanage" is one click, no confirmation
- **Evidence:** `App.tsx:3525-3531`: `onSentenceUnfitToOrphanage` calls `sentenceUnfitToOrphanage(prev)` immediately; siblings Terminate/Purge go through `setRitePrompt` + preview (`App.tsx:3471-3524`). `eugenicsEngine.ts:189-215` gives no ethics/atrocity cost and appends `UnterkindChild` records.
- **Impact / repro:** The only source of Unterkind and of the First Blood victim supply commits irreversibly on one click, with no names and no stated consequence — "The Mädchen will use them soon enough" appears only in `markusBriefing`.
- **Fix:** route it through the existing confirmation/preview: list the children, say they will be branded UNTERKIND and used as First Blood fodder; acceptance: unconfirmed click changes nothing.

#### S-08 — "First Blood CRASHES" is a renderer story, not an engine story (cross-ref seats 03/17/18)
- **Evidence:** Sim 1/2 above — 6 First Blood bouts, 2,319 `advanceArenaShow(50)` steps total, zero exceptions, Domus and Arena paths both fine. `docs/madchen-blood-rites.md:65-67`: the official proof uses a **fresh** headless Chrome per bout because a second WebGL arena in one browser loses the GPU channel (`GPU state invalid after WaitForGetOffsetInRange`); "continuous play through six shows in one interactive browser remains unverified here." `tests/e2e/madchen-blood-rites.mjs` is not registered in `tests/e2e/run-e2e.mjs`.
- **Impact / repro:** A green `MADCHEN_BLOOD_RITES_OK` proves six fresh-browser bouts, not the user's continuous flow. The only documented crash is a renderer/GPU-channel failure on the second consecutive arena, and the gate works around exactly that.
- **Fix (seats 03/17/18):** add a continuous one-browser two-bout E2E (or instrument `CombatArena3D` mount/unmount + `webglcontextlost`); ensure arena teardown releases WebGL resources before the next mount; report "fresh-browser proof ≠ continuous play". My lane: no blood-rite rule change needed.

### What is already strong (keep)

Claim → code truth table (doc / copy claim · reality · anchor):

| Claim | Verdict | Where shown |
| :--- | :--- | :--- |
| Rejected parent trait is never inherited; first approved substitutes | **True** while at least one approved trait is usable | `lifeSimEngine.ts:1114-1133`; `lifeSimEngine.test.ts:422-527` (edge: S-04) |
| The Trait Standard applies "strictly to unfit heirs" | **False scope** — it also rewrites newborn traits | `PolityView.tsx:5174` vs `lifeSimEngine.ts:1162` (S-03) |
| The Mädchen's First Blood is always against a male Unterkind | True for an enrolled Mädchen; **false** on the no-Mädchen Arena card | `madchenBloodRites.ts`; `strategyEngine.ts:3875-3878`; S-01 |
| Unterkinder are not all boys; the child's own sex is recorded | **True** — `sentenceUnfitToOrphanage` keeps `h.gender`, card says "not all boys" | `eugenicsEngine.ts:189-207`; `PolityView.tsx:6306-6318` |
| Only four bloods and four drills make Elite; only Elite work in the dark | **True** | `madchenBloodRites.ts`; `madchenOperations.ts`; sim 1 ends `graduated:true` |
| Officina Generis ledger records every lineage, "struck from the roll" | **Partial** — only remains whose cause names the standard are counted | `bloodlineRegistry.ts:294-317, 389-396`; S-05 |
| Vats heat at 3 Aether/cycle while the standard is active | **True** | `financeEngine.ts:121, 142-146`; `bloodlineRegistry.ts:393` |
| Vat death is recorded; a purge costs the household what a single cull does | **False** — no remain on vat death; purge adds no atrocity debt | `eugenicsGeneticsEngine.ts:93-107`; `eugenicsEngine.ts:160-186` (S-05, S-06) |

**Where the dark fantasy has real choices (eugenics loop):** set a Standard (future births change; 3 Aether/cycle; can make a child UNFIT) → Abolish (+12 Ethical); for an unfit heir choose **Terminate** (+80 DA, +30 energy, −15 Ethical, 60 atrocity debt), **Enslave** (+60 DA, +20 energy, a slave + tier-1 organic plant, 70 debt), **Brand & Send to Orphanage** (no cost; feeds the Unterkind roll and therefore the First Blood supply — choice currently costless in every ledger, S-05/S-07), or **Purge Unfit Lineage** (same per-heir payout, no debt, S-06). The choice of Standard genuinely changes what heirs can become — this is the strongest part of the doctrine.

- **The male-first-blood rationale is implemented, not just prose.** `madchenFirstBloodOpponent` skips female Unterkinder and supplies "Unterkind Orphan" when the roll has none; `strategyEngine.ts:3875-3878` credits First Blood only for a male `unterkind_practice` victim; the card copy says "not all boys"; `sentenceUnfitToOrphanage` preserves `h.gender` ("Eugenics corrupts a child; it does not change her or his sex").
- **The four-blood ladder is real and costly.** Six bouts win Elite (four bloods + four drills); other verdicts do not advance; sim 1 absorbed 12–27 HP and reached 62 bloodlust — not a free button.
- **Mission gating is honest and specific** (`madchenOperations.ts:180-210`): "First she must bleed in the arena…", "…needs N bloodlust (has n)…", heat ≥ 80, "no such target". Elite requires 4/4 bloods + 4/4 drills. The disabled state is usually *correct*; the reason exists but is only a hover `title` (`MadchenOperationsPanel.tsx:150-160`), never visible text.
- **The Trait Standard reaches births** and is unit-tested on five paths (`lifeSimEngine.test.ts:422-527`): rejected parent trait dropped, first approved substituted, approved parent trait kept. Heredity is now a real decision, not a kill list (Wave-87 EU-03 fixed).
- **Officina Generis has a walkable ledger entity** (`ImperiumWorld3DView.tsx:1349-1382`), reads live state, and its vats line is honest about upkeep: "Vats heated · −3 Aether/cycle · N struck from the roll" (`bloodlineRegistry.ts:393`), matching `financeEngine.ts:121` and `:142-146`; the vat breathes only while active (`ImperiumWorld3DView.tsx:8002`).
- **Canon framing is adult-only.** Per `docs/gamedev-team/LEARNINGS.md:174, 201` I do not re-raise the withdrawn age-gate alarm or ask for copy to be softened; this is a consent/legibility review, not a morality gate.

### Repro for S-01 (fastest)

1. Fresh `createInitialCampaign`; add one `unterkind` entry `{ id:'u1', name:'Branded Boy', ageCycles:5, brand:'Unterkind', gender:'male' }` (organic route: add an unfit heir, set a Standard, call `sentenceUnfitToOrphanage`).
2. Do **not** enrol a Mädchen. Open `Polity → Arena` → the card "Ludi Unterkind — the Mädchen's First Blood" is enabled; its footer reads "Fighter: none — enrol a Mädchen or sentence an unfit heir".
3. Click it. `launchSpectatorBout('unterkind_practice')` sees `madchen === undefined` and `unterkind === (campaign.unterkind ?? [])[0]`, and builds `fighter:{kind:'unterkind', id:'u1'}` with no victim.
4. The bout starts with `ally_bout_u1` (24 HP / 7 atk) vs `enemy_bout_madchen` "Mädchen Cadet" (40/14) and `enemy_bout_retiarius` (44/13). After 97 steps: defeat.

## Wave-2 task

### W2-MADCHEN-FIRSTBLOOD-01 — The Arena's First Blood card may only launch a real Mädchen First Blood

- **Goal:** The "Ludi Unterkind — the Mädchen's First Blood" card either launches the named daughter's First Blood against the Ludi's male Unterkind victim, or it is unavailable and says why. It may never field the player's own Unterkind as the player's fighter and never silently picks one enrolled daughter over another.
- **Files:**
  - `src/game/madchenBloodRites.ts` — add a pure `resolveFirstBloodLaunch(campaign, requestedHeirId?) → { ok, heirId?, reason? }`: requested & enrolled → that girl; else least-advanced enrolled Mädchen (not graduated, fewest bloods, then array order); none → reason "Enrol a daughter in the Atlantis Mädchen first."
  - `src/App.tsx:1290-1335` — use the resolver; return `false` + toast when `!ok`; never build an `unterkind` fighter for `unterkind_practice`.
  - `src/components/PolityView.tsx:6201-6318` — use the same resolver; `disabled={!madchen}`; name the chosen girl; replace the footer copy.
  - `src/game/madchenBloodRites.test.ts` — resolver and source/UI assertions; `docs/madchen-blood-rites.md` — one line about the resolver.
- **Acceptance:**
  - With ≥1 Unterkind and **no** enrolled Mädchen: `arena-bout-unterkind` is `disabled`, footer reads "Fighter: none — enrol a daughter in the Atlantis Mädchen", and `resolveFirstBloodLaunch(campaign)` returns `ok:false`.
  - Calling the Arena launcher with `unterkind_practice` and the resolver's result never constructs a `spectatorBout.fighter` with `kind:'unterkind'`; a test asserts the card's onClick path is a no-op + toast when `!ok`.
  - With one enrolled Mädchen: the printed name and `victim.name` equal `madchenFirstBloodOpponent(campaign).name` (male Unterkind from roster, else "Unterkind Orphan").
  - With two enrolled (one Elite, one First Blood): the card picks the non-Elite girl; after she reaches Elite it picks the Elite only when no unfinished girl remains — either way prints her name.
  - `npx tsc --noEmit`; `./node_modules/.bin/tsx --test src/game/madchenBloodRites.test.ts`; full `npm test` (lead baseline 2,544). Optional gate: `node tests/e2e/madchen-blood-rites.mjs` exits `MADCHEN_BLOOD_RITES_OK`.
- **Out of scope:** bout math, combat enemy stats, animation/3D staging, the WebGL continuous-browser crash (S-08, seats 03/17/18), trait-standard copy (S-03), ledger/vat-death counts (S-05), purge atrocity debt (S-06), new save fields, any age-gate or copy-softening change.
- **Runner-up / next:** **W2-EUGENICS-LEDGER-02** — make the Officina Generis ledger match the deaths: call `recordRemains` for a perished gene-vat subject (`eugenicsGeneticsEngine.ts:93-107`), count it in the vats line (`bloodlineRegistry.ts:294-318, 389-396`), show "Branded to the orphanage: n" from `campaign.unterkind`, and fix the purge's missing `depositAtrocityDebt` in `eugenicsEngine.ts:160-186`; acceptance: focused tests in `eugenicsEngine.test.ts` + `bloodlineRegistry.test.ts`, full `npm test`. (Fixes S-05 + S-06; Wave-87 EU-06 still open.)

## Confidence

- **High** for S-01: line-level static read plus engine simulation produced the exact wrong roster (`ally_bout_u1` player vs Mädchen Cadet + Retiarius) and a 97-step defeat; the enable condition is a single expression.
- **High** for S-02…S-07: source and tests read directly; the life-sim tests were not re-run this seat but were read verbatim (including the `approved: []` case).
- **High** for the engine half of S-08 (both First Blood paths simulated end-to-end without throwing); **medium** for the browser explanation — quoted from the repo's own proof doc, not observed by me.
- **Medium** for "missions always DISABLED": the gate reasons are specific and honest in source, but the only user-visible part is the disabled button + hover `title`; I did not drive the UI, so I cannot say whether a particular girl was wrongly gated. Likely user-side confounds: S-01 (card enabled with no Mädchen but footer "Fighter: none") and the First Blood crash (S-08).

**Unverified**

- I did **not** run `npm test`, a focused test, or `npm run lint`; test counts are the lead's baseline, not mine.
- I did **not** run any browser, Playwright, CUA, E2E, or screenshot; no live 3D scene, no GPU channel behaviour, no `MADCHEN_BLOOD_RITES_OK` run.
- I did **not** verify whether `tests/e2e/madchen-blood-rites.mjs` is registered in `tests/e2e/run-e2e.mjs` beyond what the docs imply.
- I did **not** view `docs/madchen-first-blood-to-knife.md` or `src/game/madchenYardStory.ts`; they may add context to S-01/S-02.
- I did **not** test legacy saves missing `madchen`/`unterkind`, nor `designateHeir` / succession flows beyond reading the tests.
- I did **not** check whether any other UI surface (beyond PolityView, MadchenOperationsPanel, ImperiumWorld3DView) prints the Trait Standard scope.

Only file written is this report. No app/tests/git changes.
