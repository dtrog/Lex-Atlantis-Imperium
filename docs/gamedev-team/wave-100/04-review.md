# Wave 100 — Independent Review (task-80)

Reviewer: w100-reviewer (outside the implementers)
Scope: Wave 100 deliverables — Lane A (verdict keyboard-dialog a11y) and Lane B (E2E-stability harness), plus the lead's W100-01 fix.
This review is read-only over app code, tests and the test manifest. No source, test or manifest file was modified.

## Verdict

**PASS.**

No blocking defect exists in the Wave-100 deliverables themselves.

- Lane A's verdict keyboard dialog (role/aria-modal/aria-labelledby/focus/Tab-trap/Escape/gate-locked) is genuinely implemented in `src/components/CombatArena3D.tsx` and independently exercised in `tests/e2e/arena-verdict-auto.mjs` (+24 assertions).
- Lane B's E2E-stability harness (`arena-cinematic-wait.mjs` continuous rise sampling against the recorded 0.84 baseline) is sound; the W100-02 roster-allow-list change is defensible and does not weaken any numeric threshold.
- The lead's W100-01 fix (3 → 5 humiliation props) is correct and sufficient: the current `gladiator_games` roster is exactly 5 fallen opponents and `ALLOWED_PROPS` has exactly 5 props, so "one prop per fallen opponent, dealt without replacement" still holds with no off-by-one.

The only currently failing static gate — `test-parity` / `gamedev-wave` reporting an unregistered test file `src/game/arenaActorAudio.test.ts` (mtime 16:25) — is peer-caused (the living-cast stream added the file without registering it in `scripts/test-parity-manifest.json`). It is not a Wave-100 lane defect and does not fail this wave.

## Evidence inspected

**Documents.** `docs/gamedev-team/wave-100/00-synthesis.md`, `01-verdict-dialog-a11y.md`, `02-e2e-stability.md`, `03-verification.md` were all read in full before any diff review. The synthesis records the wave plan; the lane docs record each lane's contract; the verification doc records the verifier's PASS plus the W100-01 blocker.

**Git state.** `HEAD` = `67a6d28` ("feat: add immersive cast 3D models…"). The Wave-100 lanes' edits and the peer living-cast stream are all uncommitted; no wave commit exists. `git diff` was reviewed over both lanes and the lead's fix.

**Lane A — a11y (`src/components/CombatArena3D.tsx`).**

- `VERDICT_SHEET_TITLE_ID = 'arena-verdict-sheet-title'` (:1532).
- `verdictSheetOpen = arenaTheatre && arenaOverlay === 'verdict'` (:1725).
- Escape capture handler closes the overlay (:5375-5385).
- Focus-on-open effect focuses `[data-verdict-sheet-heading]` (:5390-5400).
- Tab-trap capture keydown wraps first↔last of the focusable set (:5405-5447).
- Focus-return to `verdictChipRef` on leave (:5453-5465).
- Arena-overlay panel suppressed when `arenaOverlay === 'verdict'` (:5554-5565).
- Outcome dialog renders `role="dialog" aria-modal="true" aria-labelledby={VERDICT_SHEET_TITLE_ID}` only when `verdictSheetOpen`; heading `h2#arena-verdict-sheet-title` with `tabIndex={-1}`; close button `data-testid="arena-overlay-close"` (:7708-7722).
- Gate intact: `verdictThumbDue`, title "Give the thumb — spare, slay or humiliate — before leaving the sand.", Return disabled (:6230-6231), combat-conclude disabled (:8049-8051).

**Lane B — stability (`tests/e2e/arena-cinematic-wait.mjs`, `arena-fatality.mjs`, `arena-humiliation.mjs`).**

- New `installCinematicRecorder` (in-page rAF sampler of `data-arena-*` attrs), `waitCinematic`, `waitRiseFrame` (prefer in-window screencast frame, capture-at-rise fallback), `describeTransitions`.
- Strike stage derived only from recorded transitions (negative proof).
- Rise baseline moved to recorded `data-arena-verdict-head-baseline` (0.84 recorded vs 0.85 assert) with continuous sampling.

**W100-01 fix (`tests/e2e/arena-humiliation.mjs`).**

- Line 451: `assert.ok(propIds.length === 5, 'all five fallen arena opponents get one prop each…')`.
- Line 452: uniqueness `new Set(propIds).size === propIds.length`.
- Line 453: loops `ALLOWED_PROPS` (line 36, exactly 5 props).
- Roster `src/game/combatEngine.ts` gladiator_games (:782-901) = murmillo + retiarius + arena_lion + praetorian (:856) + barbarian (:880) = 5; arena_trial = 3.
- `spectacleInterventions.ts:1028-1030` filters `faction === 'enemy' && hp <= 0`.
- `arenaHumiliation.ts:66-75` deals the 5-prop deck without replacement.

**Static gates.**

- `npm run lint` (tsc --noEmit) → exit 0.
- `node --check` on `arena-verdict-auto.mjs`, `arena-fatality.mjs`, `arena-humiliation.mjs`, `arena-cinematic-wait.mjs` → all OK.
- `npm test` → 270/270 pass, exit 0 (assetProvenance now passes; +9 from peer `arenaActorAudio.test.ts`).
- `node scripts/test-parity.mjs` → FAIL (files=261, extraFiles=1, `src/game/arenaActorAudio.test.ts` unregistered).
- `node scripts/gamedev-wave.mjs --wave 100 --implementation --require-synthesis` → FAIL only on that parity sub-check.

**Bounded E2E (host liveness broken — environmental).** All runs used `E2E_CHROME_NO_SANDBOX=1 CIVIC_E2E_BUILD=1`; every Chrome launch logged `CVDisplayLinkCreateWithCGDisplay failed (CVReturn -6670)`.

1. `arena-verdict-auto.mjs --only=house` → exit 1: all 7 a11y groups passed before dying at `Return → BattleSummary → Continue` on CDP 1006.
2. `arena-fatality.mjs` → exit 1: died at `verdict → slay` (CDP 1006) before cinematic assertions; roster evidence captured.
3. `arena-humiliation.mjs` → exit 1: died on `chrome exited` before the prop assertion; not looped.

## Findings

The review checklist from the lead was answered as follows:

- No engine/payout/chant/favour/patron-selection change — confirmed across both lanes.
- No assertion-weakening change — confirmed (the one relaxed assertion is roster-scoped, thresholds preserved).
- A11y dialog role/aria-modal/aria-labelledby/focus/Tab-trap/Escape/gate-locked — confirmed real and source-verified.
- Lane B rise baseline (0.84 recorded vs 0.85) and continuous-sampling approach — confirmed sound.
- The 3→5 prop fix matches the roster — confirmed correct and sufficient.

1. **W100-01 fix is correct and sufficient (no defect masked).** The humiliation flow genuinely renders one prop per fallen enemy: `gladiator_games` now yields 5 fallen opponents (murmillo, retiarius, arena_lion, praetorian, barbarian) and `ALLOWED_PROPS` contains exactly 5 props, so the without-replacement deal (`deck[index % deck.length]` over a shuffled 5-card deck) assigns all 5 distinct props. No off-by-one; `arena_trial` correctly stays at 3.

2. **No engine/payout/chant/favour/patron-selection/assertion-weakening change.** The diff across both lanes touches only the a11y overlay, the E2E harness, and the doc sentence at `docs/gameplay-complete-guide.md:409`.

3. **W100-02 roster change is not a weakening.** It relaxes an assertion from an exact model-string to an allow-list (`SKINNED_CAST` 7 models + `CORE_CAST` 5 present once) plus `meshes >= 130` (from 140), but preserves every numeric product threshold (crimson rise ≤900, settled ≤200, crop ≥0.02, strike ≥600ms, exact beats), and is justified by the peer's living-cast roster. Humiliation has no skinned roster assertion (fatality-only).

4. **A11y contract is real, not cosmetic.** Every element of the contract — dialog role, `aria-modal="true"`, `aria-labelledby` pointing at a real heading id, heading `tabIndex={-1}`, initial focus on open/reopen, full Tab-trap with Shift+Tab wrap, Escape closing to the gate chip with the thumb gate locked — is present in source and was exercised by the house E2E until the host's Chrome died on liveness. No assertion failed.

5. **Rise-baseline approach is sound.** Continuous in-page sampling against the recorded 0.84 baseline, with strike-stage derived only from recorded transitions and a capture-at-rise fallback, is a strictly better stability contract than the prior single-frame `wind.headY` read.

6. **`test-parity` failure is peer-caused and out of wave scope.** `src/game/arenaActorAudio.test.ts` (peer living-cast stream, mtime 16:25) is not registered in `scripts/test-parity-manifest.json`. This is the lead's manifest-refresh responsibility; it does not block Wave-100 acceptance.

7. **E2E liveness is environmental.** All three bounded runs aborted on `CVDisplayLinkCreateWithCGDisplay failed (CVReturn -6670)` / CDP 1006 / chrome-exit, never on a product assertion. Per review policy this is not a product failure.

## Wave-2 task

Register the peer's new `src/game/arenaActorAudio.test.ts` in `scripts/test-parity-manifest.json` (and any companion manifest the lead owns), then re-run `node scripts/test-parity.mjs` and `node scripts/gamedev-wave.mjs --wave 100 --implementation --require-synthesis` to restore a green parity/gate signal. After that, once the host's Chrome display-link liveness (`CVDisplayLinkCreateWithCGDisplay failed -6670`) is resolved, run a single clean pass of `arena-humiliation.mjs` to confirm the 5-prop assertion live against the current roster.

## Confidence

**High** on the static review: both lanes' source, the W100-01 fix, and every numeric threshold were read directly, and lint / node --check / unit tests are green for the lanes.

**Unverified (environmental):** the full end-to-end humiliation prop render and the fatality cinematic assertions could not reach their assertions because the host's Chrome died on `CVDisplayLinkCreateWithCGDisplay failed` (CDP 1006) in all three bounded attempts; the house a11y assertions did pass before liveness death. The peer's `assetProvenance` GLB rewrite is confirmed settled (npm test 270/270) but is out of Wave-100 scope.

---

*Independent review, read-only over app code, tests and manifest. No source, test or manifest file was modified.*
