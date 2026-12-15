# 42 · Wave 39 — The Clean Sand (design spec, task t2)

**Status:** implemented and verified as part of Wave 39. The Clean Sand shipped together with the Ludus Roll-Call (spec `43-candidate-ludus-roll-call.md`) in the same wave; the "deferred" notes in §1 and §8 are preserved as the design-time record. Final result and evidence: §10. Not committed by the implementation task; staged for the captain's final gate.
**Baseline:** `main` @ `c6fd03f` (clean except `.agent-teams/`), `npm run lint` clean, `npm test` 1765 / 1765, arena suites re-run for this spec 48 / 48, LA E2E last recorded 41 / 41 on the GPU host (`tests/e2e/wave38-la-final-gpu.log`).
**Evidence:** `docs/plans/living-arena/41-arena-refresh.md` (read-only Wave 36–38 audit, untracked at design time) findings **H1** and **H2**, both re-verified by the designer against the source (anchors below). The code is right; two attributions are not.

## 1. Why this one (and not the Roll-Call)

| Candidate | Impact × (6−Effort) × (6−Risk) | Verdict |
| :--- | :---: | :--- |
| **The Clean Sand** — H1 + H2 below | ≈ 5 × 5 × 5 = **125** | **Chosen.** Two live attribution defects in the just-shipped Waves 33–38: ridicule victims are carved on the Wall / earn careers / take wounds and feed opening fervor; rival byname boons sit in the wrong body whenever a card is branded, and never reach the named rival. Tiny, surgical, unit-verifiable, no UI change. |
| The Ludus Roll-Call (roll-call panel, release-on-fall, Strip, normalizer hardening) | ≈ 4 × 4 × 4 = 64 | Deferred, fully specified in `43-candidate-ludus-roll-call.md`; pick it up next. |
| Court Ledger on the War Table | ≈ 5 × 4 × 4 = 80 but display-only, living-world scope | Deferred to its own world wave. |
| `favor_called` / rival leaders / crowd readability / grade-vs-boredom | larger or moves settled math | Out of scope. |

The rest of `41-arena-refresh.md` (M1–M5: rival name variants, non-champions in the dossier, 64-cap eviction order, duplicate-name collapses, corrupt `boutEvents`, L1/L2) is real but **not this wave**; see §8 follow-ups.

## 2. Defect H1 — non-roster fighters enter the Ludus ledgers

**What happens now.** A ridicule card (Ludi Asyli, Captivi, Unterkind practice, poultry/monstrum/pram/cruelty, `madchen`) fields its victim as a player-faction ally unit `ally_bout_<id>` (`src/game/combatEngine.ts:1744`). `buildCombatOutcome` (`combatEngine.ts:3205–3224`) reports **every** player-faction unit for which `arenaFighterKeyForUnit` returns a key; for `ally_bout_<id>` that is `ally:bout_<id>` (`arenaGear.ts:245–260`). `arenaFighters` then feeds `recordArenaWounds` → `recordArenaCareers` → `recordArenaFallen` (`strategyEngine.ts:3250–3256`): a dead or wounded inmate gets a career, a wound row and a Wall name, and every Wall name adds `+1` opening fervor in `createCrowd` (`crowdMoodEngine.ts:123`). The same leak already existed for Wave 33 careers; Wave 38 turned it into a wall and a crowd bonus.

**Fix (source-filter, one gate).** Only roster-backed house keys are reported.
- `src/game/arenaGear.ts` — new pure export, beside `arenaFighterKeyForUnit`:
```ts
/** True when `fighterKey` names a fighter the campaign actually owns: a pet, the consort, an heir or a slave. */
export function isLudusFighterKey(campaign: CampaignState, fighterKey: string): boolean;
```
  Split `fighterKey` at the first `:`; empty/missing id → false. Accept only:
  - `beast:<id>` → `(campaign.pets ?? []).some(p => p && p.id === id)` (any owned/tamed pet, **not** only the active pet — a laboratory hybrid loosed in a hybrid spectacle lives in `campaign.pets` and is a real Ludus beast);
  - `spouse:<id>` → `campaign.dynasty?.spouseAgentId === id`;
  - `child:<id>` → `(campaign.dynasty?.heirs ?? []).some(h => h && h.id === id)`;
  - `slave:<id>` → `(campaign.slaves ?? []).some(s => s && s.id === id)` (do **not** require `health > 0`: the slave who just fell is still in the roster when the outcome is built and must be reported as `survived: false` so the Wall can carve it before the roster removes it);
  - everything else (`ally:…`, `foe:…`, unknown kind) → false.
- `src/game/combatEngine.ts` (`buildCombatOutcome`, arenaFighters loop ~3214): after `const fighterKey = arenaFighterKeyForUnit(campaign, unit.id); if (!fighterKey) continue;` add `if (!isLudusFighterKey(campaign, fighterKey)) continue;` (import from `./arenaGear`; check for an existing import line first). **Do not** change `arenaFoes` (enemy reporting) or the `arenaFighters` shape.
- No change to `recordArenaCareers` / `planArenaWounds` / `recordArenaFallen` / `applyArenaOutcomePost` order. Outcomes that arrive without `arenaFighters` (all victims filtered out → field is omitted, as today when empty) already leave campaigns untouched.

**Result.** Victim wounds, careers and wall names disappear at the source; no opening fervor from ridicule deaths; real roster fighters (beast, consort, heir, slave) still get careers, wounds and the Wall as before.

## 3. Defect H2 — rival boons are applied before branding, to the wrong name

**What happens now.** `createCombatEncounter` (`combatEngine.ts:2087–2098`) applies `arenaRivalBoonForName(campaign, foe.name)` to enemy units while the card still holds stock names. Champion's Court (`App.tsx:1314–1325`: `brandChallengerChampion`) and Ludus Magni (`App.tsx:1376–1396`: `brandGladiatorRival`) then **rename and boost the strongest enemy**. Reproduced in the audit: a 5-win Murmillo dossier (`+3` attack) leaves the stock `Murmillo Arena Champion`'s boon on the renamed `Lucius the Challenger` (attack 21 = 16 base + 3 murmillo boon + 2 Champion's Court), while `outcome.arenaFoes` reports the new name `foe:lucius-the-challenger`, so the real Murmillo rival never accrues the bout and the new rival gets a boon it did not earn.

**Fix (apply once, at show start, on the final card).**
- `src/game/combatEngine.ts` — delete the `isArenaEncounter` boon block from `createCombatEncounter` (lines ~2086–2098; remove the now-unused local if nothing else uses it). Add an exported pure helper:
```ts
/**
 * Wave 39 — apply rival byname boons to the enemy units of a finished arena card.
 * Called once by startArenaShow AFTER branding/stipulation/calling transforms, so the
 * boon is looked up by the name the rival actually fights under. Returns the same
 * combat reference when no enemy has a boon; never adds a boon twice by itself.
 */
export function applyArenaRivalBoons(combat: CombatState, campaign: CampaignState): CombatState;
```
  Semantics identical to today's loop but over `combat.units`, enemy faction only: `const rivalBoon = arenaRivalBoonForName(campaign, foe.name);` (keep the local variable named `foe` so the existing parity regex `/arenaRivalBoonForName\(campaign, foe\.name\)/` in `docParityRegistry.test.ts:7319` still matches `combatEngine.ts`); if `attack !== 0` add it with `Math.max(1, …)`; if `maxHp !== 0` add it to `maxHp` and `hp` with `Math.max(1, …)`; leave non-enemy units untouched; build a copy of the unit only when changed; return the same `combat` reference when nothing changed.
- `src/game/arenaShow.ts` — in `startArenaShow(combat, campaign)` (line 644, rename the unused `_campaign` to `campaign`): after the early returns (`if (combat.arenaShow) return combat; if (combat.phase !== 'player') return combat;`) set `combat = applyArenaRivalBoons(combat, campaign);` before any state is derived from `combat.units`. Import the helper from `./combatEngine` (the file already imports `resolveElementalCombo` from it). The existing `if (combat.arenaShow) return combat;` guard is the single-application guard: a started show is returned untouched.
- All live arena paths already pass through `startArenaShow` after their transforms (`App.tsx` 1005, 1035, 1174, 1236, 1325, 1396) and the real-time show never reads `unit.intent`, so no intent recomputation is needed. No App handler changes.
- Non-goals: do not change who gets reported in `arenaFoes` (M1/M2/M4 are follow-ups), do not touch `championCourt.ts` or `arenaRivals.ts` branding boosts, do not touch enemy stats beyond this helper.

**Result.** A plain arena card behaves exactly as before (boon applied to the stock-named unit). A branded card gives the boon of the final name to the branded unit, and the stock rival's dossier no longer lends its teeth to a stranger.

## 4. Files

- **New:** `docs/plans/living-arena/42-wave39-clean-sand.md` (this file).
- **Engine:** `src/game/arenaGear.ts` (`isLudusFighterKey`), `src/game/combatEngine.ts` (`buildCombatOutcome` filter; remove boon block from `createCombatEncounter`; add `applyArenaRivalBoons`), `src/game/arenaShow.ts` (`startArenaShow` calls the helper).
- **Tests:** `src/game/arenaFoes.test.ts` (boon assertions now via `startArenaShow`), `src/game/docParityRegistry.test.ts` (rival boon parity setup via `startArenaShow`; keep/refresh regex), new `src/game/arenaCleanSand.test.ts` (or additions in `arenaFallen.test.ts` + `combatEngine.test.ts`; one new colocated `*.test.ts` is preferred for H1+H2 together).
- **Docs/parity (t4):** `docs/arena-breeding-gambling.md` (Rivals' Dossier *Teeth* bullet; new *The Clean Sand* subsection after the Wall of Names), `src/game/docParityRegistry.ts` (new row after `arena-fallen-wall`; update `arena-rivals-dossier` note), `docs/gameplay-complete-guide.md`, `docs/feature-overview-good-and-evil.md`, `DOCUMENTATION.md`.
- **Not touched:** `src/App.tsx`, `PolityView.tsx`, `CombatArena3D.tsx`, `types.ts`, `saveSystem.ts`, `strategyEngine.ts`, `arenaFallen.ts`, `arenaHonour.ts`, `arenaWounds.ts`, `arenaTraining.ts`, office/racing files, any doc other than those listed.

## 5. Tests (unit — the primary proof)

**New `src/game/arenaCleanSand.test.ts` (node:test, colocated):**
- `isLudusFighterKey`: true for an owned pet (`beast:<petId>`), the consort (`spouse:<spouseAgentId>`), an heir (`child:<heirId>`) and a slave (`slave:<id>`, including `health: 0`); false for `ally:bout_w29`, `ally:<id>` (non-spouse ally), `foe:murmillo-arena-champion`, unknown ids (`beast:nope`, `slave:nope`), malformed keys (`''`, `'beast'`, `'beast:'`, `':x'`), and a campaign missing `pets`/`dynasty`/`slaves`.
- **H1 end-to-end through the engine:** `createInitialCampaign(PROFILE)` → `createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, { spectator: true, spectatorBout: { category: 'ludi_asyli', fighter: { kind: 'asylum', id: 'w29', name: 'Mad Livia' } } })` confirms `ally_bout_w29` is fielded → set that unit `hp: 0`, set all enemies alive, build the outcome with `buildCombatOutcome(state, campaign)` → `outcome.arenaFighters` is `undefined` or contains no `ally:` key (only the real house units, if any, are reported) → `applyCombatOutcome(campaign, outcome)` leaves `arenaCareers`, `arenaWounds` and `arenaFallen` free of `ally:bout_w29` (and `arenaFallenFervor` 0).
- **H1 control:** a house card with the active beast (or a slave) that falls still reports `beast:<id>` / `slave:<id>` with `survived: false`; after `applyCombatOutcome` the Wall carves it and its career advances (mirror the existing `arenaFallen.test.ts` lost-beast fixture shape).
- **H2 plain card:** campaign with a 5-win `foe:murmillo-arena-champion` dossier → `createCombatEncounter` alone yields the stock attack (no boon yet) → `startArenaShow(encounter, campaign)` yields `attack = plain + 3` on the stock Murmillo, and `startArenaShow` called a second time on the started result changes nothing (same reference, no double boost).
- **H2 branded card (the regression):** same campaign → `createCombatEncounter` → `brandChallengerChampion(encounter, 'Lucius the Challenger')` → `startArenaShow(branded, campaign)`: Lucius's attack equals the branded attack with **no** Murmillo boon (and no boon for a name with no dossier), and the renamed unit does not carry a boon keyed by its old name. Same with `brandGladiatorRival(encounter, rival, false)` where `rival.name` has its own dossier (e.g. 3-win name → `+2`): the final unit gets exactly the final name's boon on top of the branding boost, once. A fresh `createCombatEncounter` on a plain campaign is still unboosted (catalog stays fresh).
- **H2 settling consistency:** after the branded show's outcome, `outcome.arenaFoes` carries the final name's key and `recordArenaRivals` credits the final rival, never the stock one.
- Update `arenaFoes.test.ts` ("rival byname boons…", ~262–295): wrap `createCombatEncounter(...)` in `startArenaShow(…, campaign)` (or assert the helper) so the boon is read from a started show; keep every existing expected number (`+3 attack`, `+4 max HP/hp`, Fallen none, fresh catalog).
- Update `docParityRegistry.test.ts` (~7279–7287): start the two combats with `startArenaShow(…, campaign)` before reading Murmillo attack; keep `assert.match(source('src/game/combatEngine.ts'), /arenaRivalBoonForName\(campaign, foe\.name\)/)` green via the helper; add a source pin that `arenaShow.ts` calls `applyArenaRivalBoons(combat, campaign)` (in the new parity row's test if preferred).

**Commands (t3, then t5):** `npm run lint`; `npm test` (expect 1765 + new tests, 0 fail); `npm run build`.

## 6. E2E / browser plan

No UI or DOM change, so **no new LA test is required**. Browser work is regression-only (t5, GPU host, no `--swiftshader`):
- `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --filter="LA-33"` (a real-time show that mounts `CombatArena3D`) or the armory-only set `--filter="LA-(39|40|41)"` to prove the show still starts and the Armory is untouched; record JSON/log as `tests/e2e/wave39-*.json|log`.
- If the host is quiet, the full `--tier=1 --filter="LA-"` regression expecting **41 / 41** unchanged.

## 7. Docs and doc-parity (t4)

- `docs/arena-breeding-gambling.md`:
  - Rivals' Dossier *Teeth* bullet: replace "`createCombatEncounter` applies `arenaRivalBoonForName` to enemy units on arena encounters only" with the new truth: `applyArenaRivalBoons(combat, campaign)` is called once by `startArenaShow` **after** branding (**the final named unit on the card**), and looks up `arenaRivalBoonForName(campaign, foe.name)`; `createCombatEncounter` no longer applies it; the catalog is still rebuilt fresh per card.
  - New subsection after the Wall of Names (before the menagerie image), heading exactly `### The Clean Sand — only the Ludus is named (Wave 39)`: only roster-backed house fighters are reported in `outcome.arenaFighters` (`isLudusFighterKey(campaign, fighterKey)`: an owned pet, the consort, an heir, a slave — dead or alive at report time); ridicule victims fielded as `ally_bout_<id>` and other `ally:` auxiliaries never enter careers, wounds or the Wall and never add opening fervor; rival boons are applied at `startArenaShow` to the final named unit (Champion's Court / Ludus Magni branding comes first), so a branded challenger receives only the boon of its own name and the stock champion's dossier keeps its own bouts.
- New parity row `arena-clean-sand` directly after `arena-fallen-wall`: `doc: 'docs/arena-breeding-gambling.md'`, `owner: 'src/game/combatEngine.ts'`, `includes` pinning the heading, `` `isLudusFighterKey(campaign, fighterKey)` ``, `` `ally_bout_<id>` ``, `` `applyArenaRivalBoons(combat, campaign)` ``, `` `startArenaShow` ``, "the final named unit on the card", and "never enter careers, wounds or the Wall". Keep every existing `arena-fallen-wall` / `arena-rivals-dossier` include string present in the doc; update the `arena-rivals-dossier` note (Wave 39 supersedes the "createCombatEncounter applies" sentence).
- `docs/gameplay-complete-guide.md` Wave 39 bullet; `docs/feature-overview-good-and-evil.md` row (*The Clean Sand — Only the Ludus Is Named*); `DOCUMENTATION.md` Wave 39 entry + parity sentence.

## 8. Follow-ups (explicit non-goals of this wave)

- **The Ludus Roll-Call** — specified in `43-candidate-ludus-roll-call.md` (roll-call panel, release-on-fall, Strip, living-only panels, normalizers). Strongest next feature wave.
- **M1** rival identity by canonical key (stock name variants split one champion's dossier); **M2** non-champions (cockerels, wolves, Unterkind victims) in the Rivals' Dossier; **M3** `recordArenaRivals` grows past 64 and the normalizer keeps the oldest; **M4** duplicate-name collapse order dependence; **M5** corrupt `boutEvents`/`spectacleLedger` elements crash the arena render; **L1** untamed active pet offered by the Training Yard; **L2** `arena-rival-` testid prefix overlap.
- **Court Ledger on the War Table** (world-side; closes the "visible at the War Table" doc drift); `favor_called`; rival-faction leaders; dead `ENVOY_LETTER_*` constants; vacuous "graded only" envoy gate.

## 9. Acceptance checklist

- [x] `isLudusFighterKey` exists in `arenaGear.ts` and gates `arenaFighters` in `buildCombatOutcome`; a lost Ludi Asyli / Captivi / Unterkind / poultry / madchen card writes no `ally:bout_*` career, wound or Wall name and adds no opening fervor; a fallen own beast/slave/consort/heir is still reported, scarred, carved and credited.
- [x] `createCombatEncounter` no longer applies rival boons; `applyArenaRivalBoons(combat, campaign)` exists in `combatEngine.ts` and is called once from `startArenaShow` after branding; a branded challenger carries only its final name's boon (none from the stock name), a plain card keeps today's boons, and a second `startArenaShow` is a no-op.
- [x] Branded-card settlement credits the final rival key, not the stock one.
- [x] `npm run lint` clean; `npm test` green (≥1765 + new tests); `npm run build` green; `arenaFoes.test.ts` and the rival parity checks pass under the new entry point. (Wave-39-scoped gates green; the final shared-tree gate is the captain's to re-run — see §10 release caveat.)
- [x] New parity row `arena-clean-sand` + updated Rivals' Dossier sentence + docs (`arena-breeding-gambling.md`, gameplay guide, feature overview, `DOCUMENTATION.md`) landed; registry tests green.
- [x] Regression E2E (show smoke and/or full `LA-` 41 / 41 unchanged) recorded in `tests/e2e/wave39-*` and this plan updated with the result; `git diff --stat` lists only §4 files. (The shared tree also carries concurrent unrelated workstream edits, excluded from the Wave 39 staged set; the full `LA-` regression is now 42 / 42 with LA-42.)

## 10. Closeout result (Wave 39, final)

**Implementation.** Clean Sand landed in commits `21a2a07` / `c99fce3`; the Ludus Roll-Call (spec 43) landed in `fd16a3a`; final gap fixes and review closures sit on top of `668326c` in the working tree, staged for the captain (no commit by the implementation task). Clean Sand final anchors: `isLudusFighterKey` in `src/game/arenaGear.ts`; the gate in `buildCombatOutcome` (`src/game/combatEngine.ts`); `applyArenaRivalBoons` (`src/game/combatEngine.ts`) called once from `startArenaShow` (`src/game/arenaShow.ts`) after branding; unit proof in `src/game/arenaCleanSand.test.ts` plus `arenaFoes.test.ts` and the `arena-clean-sand` parity row.

**Verification (t2 verifier, PASS — no blocking findings).** `npm run lint` exit 0; `npm test` 1797/1797 pass, 0 fail; targeted arena + parity suites 592/592 pass across 34 files; targeted LA E2E `LA-(33|37|39|40|41|42)` 6/6 pass on the hardware GPU path (no `--swiftshader`); full `LA-` regression **42/42 pass** (292.2 s, LA-42 included). Logs kept under `/tmp/wave39-verifier-*`; QA artifacts in `tests/e2e/wave39-qa-summary.md`, `wave39-qa-targeted-gpu.json`, `wave39-la-gpu.json`, `wave39-la-final-gpu.json`, `wave39-la42-verify-gpu.json`.

**Review (t3 reviewer, APPROVE).** No blocking findings. Four LOW findings closed in t4: (1) twin-only `unequipArenaWeapon` now names the fitted twin's weapon in its message; (2) a fallen Roll-of-Honour chip uses the wall snapshot byname and falls back to the recomputed title only when the wall has none; (3) `normalizeArenaCareers` / `normalizeArenaRivals` reject array-valued rows so corrupt leading rows never consume a cap slot; (4) LA-42 now also asserts the ghost's stored loadout key survives Strip and no `hybrid:<petId>` key remains. Unit tests added for (1)–(3).

**Release caveat.** The shared working tree also contains unrelated concurrent workstream edits (cursus/corridor/constitutional, `.agent-teams/*`, `docs/screenshots/*.png`), which are excluded from the staged Wave 39 set. At t4 closeout the shared-tree `npm run lint` fails only on unrelated untracked `src/game/cursusChampionship.test.ts:305` and `src/game/corridorLedger.test.ts:170,178`; Wave 39's own files, arena tests, parity checks and build are green. The captain should run the final gate on the staged/landed tree once the other workstream lands or in an isolated snapshot.
