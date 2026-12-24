# Wave 101 — 01 Redteam + Testing Review

## Verdict

**PASS (advisory).** The Wave 99–100 landings are sound in the paths they actually cover. Household upkeep (W2-ECON-98-01), verdict memory, the verdict Acta face, the patron named-thumb condition (W2-MACH-97-01), and the Empty Cup void (W2-CHEM-EMPTY-CUP-98) all hold up under source inspection — no break found, no soft-lock, no money/ethics/authority double-apply. The one material gap is scope, not correctness: the Wave-100 verdict keyboard-dialog contract (`verdictSheetOpen`) is gated on the fullscreen arena theatre, so a player who exits fullscreen mid-show and reaches the terminal verdict gets the verdict card with **no** dialog semantics, focus trap, heading focus, close button, or Escape. The E2E that certifies the dialog only ever drives the fullscreen theatre, so it cannot catch this. Recommend a Wave-102 task to extend the dialog contract to the non-fullscreen outcome strip and add a coverage case.

## Evidence inspected

All anchors are line numbers at HEAD `67a6d28` (working tree carries uncommitted Wave 99/100 changes; see Confidence).

**Verdict keyboard dialog — Wave 100 (W2-A11Y-100).**
- `src/components/CombatArena3D.tsx:1722` `arenaTheatre = Boolean(arenaShow && battleFullscreen)`; `:1725` `verdictSheetOpen = arenaTheatre && arenaOverlay === 'verdict'`.
- `src/components/CombatArena3D.tsx:1667` `battleFullscreen` initialises `Boolean(autoTheatre && combat.arenaShow)`; `:1538` `autoTheatre = false` default; `src/App.tsx:4539` passes `autoTheatre={… || Boolean(combat.arenaShow)}`.
- `src/components/CombatArena3D.tsx:5373-5387` capture-phase Escape: only bound `if (!battleFullscreen) return`; with no overlay it calls `leaveBattleFullscreen()`.
- `src/components/CombatArena3D.tsx:5393-5400` focus-on-open targets `[data-verdict-sheet-heading]`; `:5406-5447` Tab/Shift+Tab trap; `:5449-5467` focus-return to the Verdict chip; all gated on `verdictSheetOpen`.
- `src/components/CombatArena3D.tsx:5677-5684` terminal auto-open `setArenaOverlay('verdict')`, gated only on `hasArenaShow && arenaShow?.finished`.
- `src/components/CombatArena3D.tsx:7706-7737` the sheet: `role`/`aria-modal`/`aria-labelledby`/`data-verdict-sheet` and the heading + close button are all `verdictSheetOpen`-gated.
- `src/components/CombatArena3D.tsx:5556-5564` the `arena-overlay-panel` (`aria-modal="false"`) is only rendered for non-verdict overlays.
- `src/components/CombatArena3D.tsx:6190-6236` the Verdict chip and header conclude are inside `{arenaTheatre && …}`.

**Household upkeep — W2-ECON-98-01.**
- `src/game/financeEngine.ts:108` `HOUSEHOLD_UPKEEP_PER_CYCLE = 300`; `:117-119` `personalUpkeep` returns the flat 300; `:128-135` `chargePersonalUpkeep` floors at 0 and repairs NaN/negative/Infinity purses to 0.
- `src/game/strategyEngine.ts:4769` wires `chargePersonalUpkeep(settledCycle)`; `src/game/financeEngine.test.ts:414-491` covers the flat charge, the 0 floor, and the NaN/Infinity repair.

**Verdict memory / Acta face / patron thumb.**
- `src/game/verdictMemory.ts:26-38` constants (`VERDICT_HISTORY_CAP=3`, chant favour 6, ignored 4, mercy satiety 8); `:52-56` the satiety ladder; `:120-133` `verdictChant` thresholds; `:175-238` `verdictPayout`; `:94-111` `normalizeVerdictHistory` cap 3 with name fallback.
- `src/game/actaDiurna.ts:216` `ACTA_VERDICT_ACT_MAX=44`; `:262-280` `verdictActaFace`; `:242-260` `clipVerdictVictimName` word-boundary cut + connector drop.
- `src/game/arenaPatronage.ts:32` `PATRON_DEFIANCE_FAVOR=4`; `:39` `VERDICT_CONDITION_RATE=4`; `:250-254` `namesThumb` seed and `requiredVerdict`; `:329-335` verdict condition requires victory + exact thumb; `:367-383` defiance favour; `:428-444` `stagedPatronAsk`.
- `src/game/arenaSeason.ts:282-321` request normalisation preserves `requiredVerdict` only for `condition === 'verdict'`; `:457-487` `normalizeArenaSeason`.

**Empty Cup void — W2-CHEM-EMPTY-CUP-98.**
- `src/game/asceticEngine.ts:219-222` `emptyCupBrokenThisCycle`; `:232-260` `voidEmptyCupOnDose` restores streak/total/lastCycle/coinVows and reverses authority, dinarii, and ethics deltas; `:309-385` `keepObservance` records the `emptyCupKeep` snapshot (`:356-368`) with the stipend gated to 3-cycle milestones holding at least one coin vow (`:338-352`).
- Consumers: `src/game/viceEngine.ts:504` and `src/game/spectacleInterventions.ts:346`.

**E2E coverage.**
- `tests/e2e/arena-verdict-auto.mjs:245-294` asserts role=dialog, aria-modal=true, aria-labelledby, heading focus, the Tab order `close → spare → slay → humiliate → close`, Shift+Tab wrap, and Escape-to-chip; `:436-455` the patron named-thumb −4 refusal price; `:464` the no-named-thumb note absence. Booted via `?autostart`, which enters the fullscreen theatre.

## Findings

| # | Severity | Finding | Evidence |
|---|----------|---------|----------|
| 1 | P2 | The Wave-100 verdict dialog contract is fullscreen-only. `verdictSheetOpen` requires `arenaShow && battleFullscreen` (`CombatArena3D.tsx:1722-1725`). Escape with no overlay calls `leaveBattleFullscreen()` (`:5373-5387`), and the "Exit Full Screen" button (`:6180-6189`) also leaves fullscreen while the show is still live. When the show then finishes, the terminal auto-open (`:5677-5684`, gated only on `hasArenaShow && arenaShow?.finished`) sets `arenaOverlay='verdict'`, but the sheet renders with `role`/`aria-modal`/`aria-labelledby` undefined (`:7709-7712`), no heading and no close button (`:7717-7737`), and no Tab trap (`:5407`) or Escape-to-chip (`:5374`). A keyboard or screen-reader player in that state gets the verdict card as a bare div with no dialog semantics and no close affordance. Not a soft-lock — the in-sheet `combat-conclude` (`:8047`) still resolves the bout. | `CombatArena3D.tsx:1722-1725, 5373-5387, 5677-5684, 7706-7737` |
| 2 | P3 | The E2E that certifies the dialog contract cannot catch finding 1. `arena-verdict-auto.mjs` boots both house and patron modes via `?autostart`, which lands in the fullscreen theatre; there is no case that exits fullscreen mid-show and then asserts the terminal verdict's dialog semantics. | `tests/e2e/arena-verdict-auto.mjs:5, 228-294` |
| 3 | P3 | `patronNamedThumb` compares the patron's named thumb against `verdictPreviews.humiliate.chant` to suppress the −4 refusal label when the patron thumb equals the crowd chant (`CombatArena3D.tsx:5168-5171`). This is correct today because every preview shares the crowd chant, but it is an indirect coupling: a future change that gives humiliate a distinct chant would silently restore or suppress the label. A direct `chant` reference (e.g. a single `crowdChant` value) would be less brittle. | `CombatArena3D.tsx:5168-5171` |

No break was found in household upkeep, verdict memory, the verdict Acta face, the patron named-thumb settlement, the Empty Cup void, or `arenaSeason` save normalisation. The Empty Cup void in particular is correct: `voidEmptyCupOnDose` reverses the keep's stipend/ethics deltas while leaving the dose's own purse cost and ethics penalty intact (`asceticEngine.ts:232-260`).

## Wave-2 task

Extend the verdict dialog contract beyond the fullscreen theatre: when `arenaOverlay === 'verdict'` and the arena show is finished but `battleFullscreen` is false, render the outcome strip as `role="dialog"` `aria-modal="true"` `aria-labelledby` with the heading, close button, Tab trap, and Escape-to-chip (or re-enter fullscreen on verdict open), then add an `arena-verdict-auto.mjs` case that exits fullscreen mid-show, waits for the terminal verdict, and asserts the dialog semantics, focus-on-heading, and Escape return. Owned by the Wave 102 implement seat; verified by the Wave 102 redteam/testing seat.

## Confidence

High for the covered path: the Wave-100 dialog contract, the Wave 98 upkeep/void math, the Wave 96 verdict memory, the Wave 99 Acta face, and the Wave 97 patron condition were each traced end-to-end from constant to settlement, and their unit tests pin the same numbers. Medium for the non-fullscreen path: this review is static source inspection, not a runtime browser session, so the exact visual state of the non-fullscreen outcome strip after a fullscreen exit is inferred from the render gates rather than observed.

Unverified:
- `npm test`, `npm run lint`, and a fresh `tests/e2e` run were not executed in this review (read-only seat; the evidence above is source + existing test assertions, not new execution).
- The non-fullscreen verdict behaviour after `leaveBattleFullscreen()` was not runtime-confirmed in a browser — only traced through `verdictSheetOpen`, the auto-open effect, and the render gates.
- The `wave:check` synthesis gate was not run here; that is the lead's step.
- LocalStorage round-trip of a staged `requiredVerdict` was not exercised against a real save; only `normalizeArenaSeason` source was read (`arenaSeason.ts:282-321`).

This review is read-only: the only file written is this report. No application, test, or git state was modified.
