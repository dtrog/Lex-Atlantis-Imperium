# Wave 99 — Synthesis: The City Hears Itself, built

**Author:** lead · **Wave:** 99 — implementation of the nine accepted Wave-98 items · **Inputs:** `docs/gamedev-team/wave-98/00-synthesis.md` (decision table + accepted briefs 1–9) and lane reports `01`–`05` in this folder.
**Written:** 2026-12-24 (Europe/Brussels), after all five lanes reported and the lead refreshed the parity manifest.
**Scope of this synthesis:** this file only. No source, test, asset or git change is made by this task.

## Decision

All nine accepted Wave-98 items were implemented in five disjoint lanes. Lane reports: **01 PASS, 02 PASS, 03 PASS (scoped), 04 PASS, 05 PARTIAL** (model, unit and lint green; the full `arena-fatality.mjs` exit 0 was not achieved because Chrome CDP 1006 killed 13 attempts). The lead's post-lane checks: `npm run lint` exit 0; `npm test` **261/261 pass, 0 fail** (20,558 ms); `npm run build` exit 0 (✓ built in 2.60s); `node scripts/test-parity.mjs` → **PARITY OK** files=261 raw=25630/25630 lexical=25630/25630 nameChecks=2686 missingFiles=0 extraFiles=0 problems=0; `node scripts/gamedev-wave.mjs --wave 98 --require-synthesis` PASS 16/0/0. Wave 99 gate passes once this file exists.

| # | Item | Lane / report | Landing |
| :- | :--- | :--- | :--- |
| 1 | W2-CRIME-ECON-98A (P0) | A `01-systems-exploits.md` | `lifeSimEngine.ts:546-583` guarded `manipulate`: pays `min(55, purse)` from the citizen, once per citizen per cycle, dry purse refuses before state moves, persuasion only on success; stamp survives `applyWorldEffects`. |
| 2 | W2-ZERSETZUNG-98-01 | A `01-systems-exploits.md` | `propagandaEngine.ts:413-425` refuses a second `rival_faction` Zersetzung in the same cycle before any cost; `stats.rivalStrikeCycle` normalised; `stepOperatives` refuses free. |
| 3 | W2-LORE-98-01 | A `01-systems-exploits.md` | `actaDiurna.ts:262` `verdictActaFace(…, maxAct = 44)` with `verdictFromActId` / `verdictVictimFromActHeadline` / `actaDiurnaInscription`; `propgandaEngine.verdictBeliefLine` feeds the Veteran Citizen blurb. Whole verdict sentence ≤56 chars on the bronze; `verdictActa` unchanged. |
| 4 | W2-ONB-99-01 | B `02-arena-verdict-legibility.md` | `CombatArena3D.tsx:5516-5528` auto-opens the verdict sheet once at terminal victory AND defeat (trial included); both CTAs gated (`:6072-6073`, `:7862-7863`) until a thumb is chosen. |
| 5 | W2-PSY-98A | B `02-arena-verdict-legibility.md` | Live `data-chant` forecast already distilled by `verdictChant`; the staged patron ask and −4 render via `arenaPatronage.ts` (`stagedPatronAsk`) at `:5087-5090`; `:5159-5168` `verdictThumbDue`/`verdictGateTitle`. |
| 6 | W2-CHEM-EMPTY-CUP-98 | B `02-arena-verdict-legibility.md` | `asceticEngine.ts` Vow of the Empty Cup voids on a same-cycle dose (Auctoritas back, streak not grown, no stipend); dose-then-keep still refused; three dosed cups pay 0 DA / 0 ethics. `viceEngine.ts`, `spectacleInterventions.ts` touched for the verdict path. |
| 7 | W2-HARNESS-REPORT-CONTRACT-01 | C `03-gate-contract.md` | `scripts/gamedev-wave.mjs` full-review waves fail closed: H1, file:line evidence anchor, Unverified, read-only footer, unfilled-phrase / uppercase marker rejection; warn on length outside 150–250; `--implementation` and historical waves unchanged. `gamedevWaveGate.test.ts`: 18 cases (6 new). |
| 8 | W2-ECON-98-01 | D `04-household-upkeep.md` | `financeEngine.ts:108` `HOUSEHOLD_UPKEEP_PER_CYCLE = 300`, `personalUpkeep`, `chargePersonalUpkeep`; called once at the tail of `advanceGlobalCycle` (`strategyEngine.ts:4769`), floored at 0, no debt/fiscus touch. `data-testid="polity-household-upkeep"` at `PolityView.tsx:1941`. 60-cycle min dinarii 460; c61 11,388 vs 29,388 before. |
| 9 | W2-LASTBREATH-CAPE-01 | E `05-lastbreath-cape.md` | `scripts/blender/arena_lastbreath_clips.py` world-space gravity-hang solve; 5 `public/models/verdict/arena_lastbreath_*.glb` rebuilt (LASTBREATH_OK ×5, 19 tracks); cape world tilt last_breath 108.0° → 11.1° (live 10.6°), shame_writhe 98.9° → 9.9° (9.6°); crimson rise 4,431 px → live 245/164 px (≤900/≤150). New ≤30° case in `verdictClips.test.ts` (10 cases). |

## Lead-verified state entering verification

| Check | Result |
| :--- | :--- |
| Repo | HEAD `e14e93d` (`feat: update arena gameplay systems, UI components, tests, and documentation`, 2026-12-24 05:38:57 +0100); worktree dirty with lane + peer edits; **no commit** by this wave. |
| Lint | `npm run lint` exit 0. |
| Unit tests | `npm test` 261 files / 261 pass / 0 fail / 20,558 ms. The two mid-wave failures are gone: `rivalSchemes.test.ts` fixed by lane A's approved cycle+1 edit; `assetProvenance.test.ts` peer manifest mismatch cleared by the peer stream. |
| Build | `npm run build` exit 0 (✓ built in 2.60s). |
| Parity | Lead refreshed `scripts/test-parity-manifest.json` for the 13 changed rows: baseline assertCallsRaw/Lexical **25276 → 25630**; logicalCases 2654 → 2686; registeredCases 2635 unchanged (the earlier README one-liner quoting 25280/2654 was stale). Per-file CASES: actaDiurna 17→19, arenaPatronage 17→18, asceticEngine 15→18, financeEngine 15→20, gamedevWaveGate 12→18, lifeSimEngine 40→43, livingWorldModel 16→17, operativeEngine 19→20, propagandaEngine 21→24, spectacleInterventions 39→41, verdictClips 9→10, viceEngine 29→31, voiceProse 4→6. |
| Gate | `--wave 98 --require-synthesis` PASS 16/0/0; `--wave 99 --implementation --require-synthesis` FAIL only on this missing `00-synthesis.md` (`5 reports checked · missing 1 · issues 1`; 01–05 all ok; parity PASS). |
| Shared tasks | `task-69`–`task-73` completed. `task-74` (verification, blocked_by 69–73) ready; `task-75` (review) pending. |

## What the verifier must re-probe independently

Read `docs/gamedev-team/wave-98/00-synthesis.md` Verification section for the nine briefs' acceptance tests. In short: manipulate purse / once-per-cycle / no-persuasion-on-failure; Zersetzung 7×simple_sabotage → one success (dinarii 415, shadow 13, influence 69); `verdictActaFace` ≤56 for slay/spare/humiliate incl. 60-char victim and unchanged `verdictActa` 67/70/94; verdict sheet auto-opens on a non-trial arena show and CTAs stay gated until the thumb; pre-victory `data-chant` equals `verdictChant(crowd, combat.crowdDemand)` and the staged patron ask shows condition + −4; Empty Cup keep-then-dose voids, dose-then-keep refused, three dosed cups pay 0; gate stub fails naming H1/Unverified/footer/evidence-anchor, compliant passes, case-insensitive marker word no longer fails; `personalUpkeep(seed) > 0`, one-cycle deduction, 40-cycle ≤9,833, floor and no debt/fiscus/AMS/dominance movement; cape tilt ≤30°, generator LASTBREATH_OK for five GLBs with same tracks/samples, crimson ceiling; lint, full `npm test`, build, parity, `--wave 99 --implementation --require-synthesis` PASS, historical waves 87/91/97/98 still pass; targeted suites; E2E twice per pass claim (`arena-fatality.mjs`, `arena-humiliation.mjs`, `acta-diurna.mjs`, `arena-verdict-auto.mjs`; `E2E_CHROME_NO_SANDBOX=1`), honest CDP 1006 recording.

## Known residual items (handed to verification/review, not accepted scope creep)

- The verdict chip `[data-testid="arena-theatre-verdict-open"]` is now a toggle and auto-opens on every show: the lead has not yet fixed the unconditional clicks in `tests/e2e/arena-animation-truth.mjs:564`, `tests/e2e/arena-postfight.mjs:83`, `tests/e2e/tier3-combinations.e2e.mjs:742`, `tests/e2e/verb-smoke-manifest.mjs:379`. Lane E made `arena-fatality.mjs` conditional; lane B owns `arena-humiliation.mjs`.
- `docs/screenshots/arena-fatality-windup-live.png` and `arena-fatality-strike-settled-live.png` still show the pre-fix run; only `arena-lastbreath-rise-live.png` was regenerated.
- The fatality E2E full exit 0 has never been observed after the cape re-authoring (Chrome CDP 1006 at 13 attempts). `arena-humiliation.mjs` passed the Wave-99 assertions then died in the pre-existing shame-writhe phase under load; the split `arena-verdict-auto.mjs --only=house` / `--only=patron` are green.
- A small hardware ring stays under the red shaft (~x1089,y567) after the LASTBREATH rebuild (art-refiner follow-up).
- Peers added uncommitted changes (`arenaAudio.ts`, `arenaVerdictCamera.test.ts`, `skinnedCastAnimation.ts`, textures) during the wave; they are not part of the nine items.

## Remaining sequence

t8 verifier (`task-74`, `docs/gamedev-team/wave-99/06-verification.md`, 150–260 lines, frozen headings) → t9 reviewer (`task-75`, `07-review.md`) → lead closeout: `08-lead-closeout.md`, `docs/gamedev-team/README.md` row 99, `LEARNINGS.md` Wave-99 section, final gate + final report. No commit unless asked.
