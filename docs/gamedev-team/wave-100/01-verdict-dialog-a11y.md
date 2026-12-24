# Wave 100 — Lane A: the self-opening verdict sheet is a keyboard dialog (W2-A11Y-99-01)

Implementer: w100-a11y-flash (task-77), delegated by lead.
Snapshot: 2026-12-24 15:31–15:42 +0100, shared working tree (other lanes' uncommitted edits kept). No commit.
The implementation was landed in the working tree by the earlier, interrupted attempt of this task at 08:10; this session re-read the contract in source, re-ran the gates and E2E, and wrote only this report. No new unit test file was added.

## Verdict

**PASS for the keyboard contract on the house show; the combined E2E mode is NOT green and full `npm test` is not 0-fail on the shared tree at lane close.**

- **Behaviour delivered** (`src/components/CombatArena3D.tsx`): the open verdict sheet is the outcome container itself and is a modal dialog —
  `role="dialog"`, `aria-modal="true"`, `aria-labelledby={VERDICT_SHEET_TITLE_ID}` where `VERDICT_SHEET_TITLE_ID = 'arena-verdict-sheet-title'` (`:1531`),
  the visible `<h2>The Verdict</h2>` (`:7681-7690`, `id`, `data-verdict-sheet-heading='true'`, `tabIndex={-1}`).
  The contract is computed by `verdictSheetOpen = arenaTheatre && arenaOverlay === 'verdict'` (`:1724`) and is absent again once the sheet closes (dialog attrs become `undefined`, `data-verdict-sheet` removed).
- **Focus on open (auto-open and chip reopen):** effect at `:5355-5364` focuses `[data-verdict-sheet-heading]` (fallback: first enabled button in the sheet, then the sheet) with `preventScroll`; deps are `[verdictSheetOpen, Boolean(fatalityCine)]`, so a slay/humiliation cinematic hiding and restoring the sheet puts focus back on the heading. The Verdict chip is `verdictChipRef` (`:1713`, attached at `:6178`).
- **Tab trap:** capture-phase `keydown` listener (`:5368-5409`) over `button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])`, filtered to `tabIndex >= 0`, rendered boxes and not `visibility:hidden`.
  Last enabled → first, Shift+Tab from first or the heading → last, and focus that fell outside the sheet (e.g. a just-disabled thumb) is pulled back inside.
  Because the gated `combat-conclude` is `disabled` until a thumb is recorded, the last enabled control is the humiliate thumb; after a thumb the conclude action joins the cycle.
- **Escape:** the pre-existing capture handler at `:5335-5349` closes any open overlay when `battleFullscreen`; its `setArenaOverlay(null)` unmounts the dialog.
  A new effect (`:5415-5429`, deps `[arenaOverlay]`) remembers the previous overlay in `previousArenaOverlayRef` (`:1714`) and, when leaving `'verdict'` while focus was inside the sheet or on `<body>`, focuses the Verdict chip (`verdictChipRef`) with `preventScroll`. Choosing another header control leaves that control's own focus alone.
- **Gate unchanged:** `verdictThumbDue` / `verdictGateTitle` are untouched; the gold Return (`:6174-6184`) and `combat-conclude` (`:8009-8022`) still render `disabled={verdictThumbDue} title={verdictGateTitle}`; Escape or the × (`data-testid="arena-overlay-close"`, `aria-label="Close verdict sheet"`, `:7691-7698`) only closes the sheet and never records a thumb.
  Reopening restores the same dialog with focus on the heading and the gate still locked.
- **Other overlays untouched:** the header panel is now rendered only for `bets`/`humiliations`/`schemes` (`arenaOverlay !== 'verdict'`, `:5518-5524`) and keeps `role="dialog"`, `aria-modal="false"`, its own `aria-label` and close button. The verdict is no longer stacked over it (`panelCount` asserted 0).
- **Docs:** one sentence appended to the Wave-99 bullet at `docs/gameplay-complete-guide.md:409` — "**Wave 100 — keyboard contract:** the open verdict sheet is a modal dialog (`role="dialog"`, `aria-modal="true"`, `aria-labelledby` its heading) that takes focus on its heading at auto-open and on every reopen from the Verdict chip, traps Tab / Shift+Tab inside the sheet, and closes on Escape with focus returned to that chip, while the thumb gate stays locked until a thumb is recorded."

**Gates, measured on the tree at 15:33–15:41:**

| Gate | Result |
|---|---|
| `npm run lint` (`tsc --noEmit`) | exit 0 |
| `./node_modules/.bin/tsx --test src/game/voiceProse.test.ts` | 6 cases, 1/1 file pass, 0 fail (exit 0) |
| `node --check tests/e2e/arena-verdict-auto.mjs` | exit 0 |
| `E2E_CHROME_NO_SANDBOX=1 CIVIC_E2E_BUILD=1 node tests/e2e/arena-verdict-auto.mjs --only=house` | **exit 0, 1/1 attempt**, `"ok":true`, all keyboard assertions pass |
| `... --only=patron` | **exit 0 on attempt 4 of 4** (attempts 1–3 lost Chrome before any product assertion; see confidence) |
| `... arena-verdict-auto.mjs` (combined, no `--only`) | **0/4 attempts green** — every failure a Chrome/CDP liveness death at a varying phase, no product assertion failed |
| `npm test` (final run 15:41) | 261 tests, 260 pass, **1 fail**: `assetProvenance.test.ts` (peer-owned GLB digests), not a lane-A file |
| `npm run build` | exit 0 (2.45 s, fresh `dist/` at 15:33) |

**Measured browser evidence (house run, exit 0):**

- `HOUSE DIALOG OPEN` — sheet `{"role":"dialog","ariaModal":"true","ariaLabelledBy":"arena-verdict-sheet-title","label":"The Verdict","headingTabIndex":"-1","hasCard":true,"hasThumbs":[true,true,true],"hasConclude":true,"closeInsideSheet":true}`, `panelCount:0`, active `{"tag":"h2","heading":true,"insideSheet":true}`.
- `HOUSE DIALOG TAB TRAP` — `tabOrder:["arena-overlay-close","spectacle-verdict-spare","spectacle-verdict-slay","spectacle-verdict-humiliate","arena-overlay-close"]`; Shift+Tab from the close button → `{"tag":"button","testid":"spectacle-verdict-humiliate","insideSheet":true}`.
- `HOUSE DIALOG ESCAPE` — overlay `none`, active `{"tag":"button","testid":"arena-theatre-verdict-open"}`, sheet `null`, chip `{"pressed":"false","text":"Verdict"}`, gate `{"returnDisabled":true,"returnTitle":"Give the thumb — spare, slay or humiliate — before leaving the sand.","concludeDisabled":false,"concludeTitles":[]}` (the conclude CTA is not in the layout while closed; unchanged Wave-99 assertGate rule).
- `HOUSE DIALOG REOPENED` — role dialog, aria-modal true, same labelledby and label, active heading inside sheet, gate `{"returnDisabled":true,...,"concludeDisabled":true,"concludeTitles":["Give the thumb — spare, slay or humiliate — before leaving the sand."]}`, thumbs all live.
- `HOUSE THUMB UNLOCKS` — clicking `spectacle-verdict-spare` gives `receipt:"spare"`, `returnDisabled:false`, `concludeDisabled:false`; then Return → BattleSummary → Continue reaches the world in the same run.

## Evidence inspected

- Brief: `docs/gamedev-team/wave-100/00-synthesis.md` (Lane A, lines 19–34: required behaviour 1–4, files, acceptance), `docs/gamedev-team/wave-99/07-review.md` (R-07 / `W2-A11Y-99-01`, finding at `:115`), `docs/gamedev-team/wave-99/02-arena-verdict-legibility.md` (report format).
- `src/components/CombatArena3D.tsx` (8581 lines, with peer edits already present): `:1531` title id; `:1712-1714` `verdictSheetRef` / `verdictChipRef` / `previousArenaOverlayRef`; `:1721` `arenaTheatre = Boolean(arenaShow && battleFullscreen)`; `:1724` `verdictSheetOpen`; `:5335-5349` Escape handler; `:5355-5364` focus-on-open effect; `:5368-5409` Tab trap; `:5415-5429` focus-return effect; `:5518-5524` overlay panel now excludes `verdict`; `:6178` chip ref (`data-testid="arena-theatre-verdict-open"`, `aria-pressed`); `:7668-7700` outcome container as dialog + heading + close; `:8009-8022` gated `combat-conclude`.
- `tests/e2e/arena-verdict-auto.mjs` (476 lines; +103/-1 in the working diff, 24 new `assert.*` calls, one removed summary line replaced with the extended one): `:99-131` `snapDialog()`; `:133-145` `pressTab(shift)` via `Input.dispatchKeyEvent`; `:244-300` the new house dialog assertions; `:469` `driver.clearErrorsAndAssertClean('arena verdict auto-open and patron ask')`.
- `docs/gameplay-complete-guide.md:409` diff (+1/-1, only the Wave-100 sentence added).
- Logs: `/tmp/e2e-house-1.log` (pass), `/tmp/e2e-patron-1.log` … `/tmp/e2e-patron-4.log` (attempts 1–3 fail, 4 pass), `/tmp/e2e-combined-1.log` … `/tmp/e2e-combined-4.log` (all fail), `/tmp/npm-test-wave100-a.log` and `/tmp/npm-test-wave100-b.log` (full unit runs).
- Host state: `uptime` mid-lane load average 12–39 with lane B's Chrome E2E and a `Blender -b --factory-startup` job running; peer writes at 15:31:40 (`public/models/rigged/matrona_consort_rigged.glb`), 15:32:53 (`src/game/combatEngine.ts`), 15:40:58 (the same GLB again).
- `scripts/gamedev-wave.mjs:86-110` (report gate headings, the read-only footer regex and the uppercase placeholder-token check; this report contains none).

## Findings

| ID | Kind | Evidence | Meaning |
|---|---|---|---|
| A11Y-100-01 | delivered | `CombatArena3D.tsx:1709-1724`, `:7670-7700` | The verdict sheet is the dialog: `role=dialog`, `aria-modal=true`, `aria-labelledby` → `The Verdict` heading (`tabindex=-1`), and the old header-only `aria-modal="false"` verdict panel is gone. E2E `HOUSE DIALOG OPEN` measured `{"role":"dialog","ariaModal":"true","ariaLabelledBy":"arena-verdict-sheet-title","label":"The Verdict","headingTabIndex":"-1","hasCard":true,"hasThumbs":[true,true,true],"hasConclude":true,"closeInsideSheet":true}`, `panelCount:0`, active `{"tag":"h2","heading":true,"insideSheet":true}`. |
| A11Y-100-02 | delivered | `CombatArena3D.tsx:5355-5409`; E2E `HOUSE DIALOG TAB TRAP` | Focus enters on the heading at auto-open and every reopen; Tab over 5 presses measured `["arena-overlay-close","spectacle-verdict-spare","spectacle-verdict-slay","spectacle-verdict-humiliate","arena-overlay-close"]` (the gated `combat-conclude` is skipped, so Tab never leaves the sheet); Shift+Tab from the close button measured `spectacle-verdict-humiliate` inside the sheet. Every Tab step asserted overlay `verdict` and `insideSheet`. |
| A11Y-100-03 | delivered | `CombatArena3D.tsx:5335-5349`, `:5415-5429`; E2E `HOUSE DIALOG ESCAPE` | Escape measured overlay `none`, active `{"tag":"button","testid":"arena-theatre-verdict-open"}`, `sheet:null`, chip text `Verdict` (`pressed:false`), Return still `disabled` with the gate title `Give the thumb — spare, slay or humiliate — before leaving the sand.`. The conclude CTA lives inside the open sheet, so after Escape it is not in the layout and `assertGate` only checks a visible conclude button (unchanged from Wave 99); on reopen `concludeDisabled:true` with the same title was measured again. |
| A11Y-100-04 | delivered | E2E `HOUSE DIALOG REOPENED`; `:287-300` | A real click on the chip reopened the sheet with the full contract: role dialog, aria-modal true, same labelledby, label `The Verdict`, active heading inside the sheet, gate still `returnDisabled:true` with title, `concludeDisabled:true` with title, all three thumbs live. Then the pre-existing checks (close stays closed, chip reopen, thumb `spare` unlocks both CTAs, Return → BattleSummary → Continue) passed in the same run. |
| A11Y-100-05 | delivered | `CombatArena3D.tsx:5518-5524`; E2E `panelCount` | Bets / humiliations / schemes keep the original `role="dialog"`, `aria-modal="false"` panel with its own label and close button. No overlapping panel is rendered with the verdict sheet. |
| A11Y-100-06 | note | Both E2E logs: `"gate":{"returnDisabled":true,...,"concludeDisabled":false,"concludeTitles":[]}` while the sheet was closed | This is the Wave-99 intentional behaviour (AR-V99-02) and was not changed: with the sheet closed the only gate the player sees is the gold Return; the conclude CTA exists only inside the open sheet. Escape does not unlock either CTA. |
| A11Y-100-07 | env | `/tmp/e2e-patron-1..3.log`, `/tmp/e2e-combined-1..4.log` | Chrome liveness deaths, not assertion failures: patron attempt 1 `chrome exited (code=0)` at `patron: verdict auto-opens with the staged ask`; attempt 2 `CDP WebSocket closed unexpectedly (code=1006)` at the same phase; attempt 3 `chrome exited (code=0)` at `patron: stage the card` (`GPU state invalid after WaitForGetOffsetInRange`); attempt 4 exit 0. Combined: attempt 1 CDP 1006 at `house card: verdict auto-open`; attempt 2 CDP 1006 at `patron: open the Arena tab and season board` (house phase had passed); attempt 3 CDP 1006 at `house card: close by hand stays closed`; attempt 4 CDP 1006 at `house card: Return → BattleSummary → Continue`. All runs were strictly sequential, one Chrome at a time, 15:33–15:40; load average was 12–39 because lane B's Chrome E2E and a Blender job were also running on the host. After the lead's coordination message I stopped heavy E2E. |
| A11Y-100-08 | env / out of scope | `/tmp/npm-test-wave100-b.log`; `stat` timestamps | Final `npm test`: 261 tests, 260 pass, 1 fail in `assetProvenance.test.ts` — digest mismatches for `public/models/matrona_consort.glb` (expected 1000748 bytes / `0d4f47d1…`, actual 1000816 / `943622cd…`) and `public/models/rigged/matrona_consort_rigged.glb` (expected 1332216 / `a0f017d5…`, actual 1332292 / `59651e17…`). Both files were rewritten by a peer Blender job at 15:40:58, during my test window; neither is a lane-A path. The earlier run at 15:31 additionally had `madchenOperations.test.ts` 1/12 fail (`first blood sits in the same show-length band as the house card`) while `src/game/combatEngine.ts` was being rewritten at 15:32:53; re-run standalone at 15:34 it passed 12/12. So the full-suite 0-fail acceptance is not met on the shared tree, for reasons outside lane A. |
| A11Y-100-09 | scope | `git diff --stat` 15:41 | Lane A edits in the working diff: `src/components/CombatArena3D.tsx` (+160/-46, the shared file also carries peer edits), `tests/e2e/arena-verdict-auto.mjs` (+103/-1), `docs/gameplay-complete-guide.md` (+1/-1), report only otherwise. `scripts/test-parity-manifest.json`, engines and lane B's `arena-fatality.mjs` / `arena-humiliation.mjs` were not touched. Parity was not run. |

### Cases asserted (no `tests/CASES` ledger in this checkout; recorded here)

| Row | Case | Result |
|---|---|---|
| C-100A-01 | Auto-opened verdict sheet exposes `role=dialog`, `aria-modal=true`, `aria-labelledby=arena-verdict-sheet-title` → visible text `The Verdict`, heading `tabindex=-1`, and holds card + three thumbs + close + conclude with no header-only panel stacked over it | pass |
| C-100A-02 | Auto-open moves focus to the heading inside the sheet | pass |
| C-100A-03 | Tab x5 cycles close → spare → slay → humiliate → close and never leaves the sheet (gated conclude skipped); Shift+Tab from close wraps to humiliate | pass |
| C-100A-04 | Escape closes the sheet (overlay `none`, dialog semantics gone), returns focus to `arena-theatre-verdict-open`, chip reads `Verdict`, Return stays disabled with the gate title | pass |
| C-100A-05 | Chip click reopens: dialog attrs + heading focus restored, gate locked (Return and conclude disabled with title), thumbs live; close stays closed; thumb `spare` unlocks; Return → BattleSummary → Continue; no browser console errors | pass |
| C-100A-06 | `--only=patron`: staged patron ask still renders and the verdict auto-opens gated | pass (attempt 4; attempts 1–3 lost Chrome before assertions) |
| C-100A-07 | Combined house+patron in one browser session | not green: 0/4, Chrome/CDP liveness only |

## Wave-2 task

**W2-E2E-COMBINED-100 — make the combined verdict-auto run survive a second show in the same browser session.** The combined (no `--only`) mode of `tests/e2e/arena-verdict-auto.mjs` was 0/4 on this host while both split modes are green: after the house show reaches `Return → BattleSummary → Continue` (or earlier in the patron show), Chrome loses its CDP socket (1006) or exits with code 0, always with a ~33–38 s session age and never on an assertion. Repro: run `E2E_CHROME_NO_SANDBOX=1 CIVIC_E2E_BUILD=1 node tests/e2e/arena-verdict-auto.mjs` on an idle host, then with load. Candidate fixes, in order: call the AppDriver's browser relaunch between shows (the split modes already get a fresh Chrome per show), or split the default into two fresh sessions inside the same invocation so the combined result equals the two green split runs. Acceptance: combined exit 0 with `"ok":true` on a quiet host and with lane B's scripts running; the `--only=house` and `--only=patron` splits unchanged; no product assertion relaxed. Out of scope for Wave 100: engine, payout, chant, favour, patron selection and the thumb gate.

## Confidence

**High** for the keyboard contract on the house card: the E2E run (exit 0) measured the dialog role, `aria-modal`, the labelled heading, heading focus at auto-open, the five-step Tab order, the Shift+Tab wrap, Escape → focus on `arena-theatre-verdict-open` with the sheet gone and Return still gated with its title, and the reopen restoring all of it before the pre-existing thumb-unlock and Return flow passed.
**High** for the static contract: `tsc --noEmit` exit 0, `voiceProse.test.ts` 6/6 pass, `node --check` exit 0.
**Medium** for the patron run (green only on the 4th attempt; the three earlier attempts died before reaching any assertion) and **Low/Unverified** for the combined mode, which I could not get green in four attempts, all liveness failures.

**Unverified**
- No screen reader (VoiceOver/NVDA) and no accessibility-tree inspection was run; the evidence is DOM attributes, `document.activeElement` and computed state, not a real assistive-technology announcement. `aria-modal="true"` does not itself hide the HUD behind the sheet from such tools.
- No real keyboard hardware: Tab / Shift+Tab / Escape were delivered through CDP `Input.dispatchKeyEvent`, not a physical key; the trap listener is a capture `keydown` handler and the native Tab default was exercised in headless Chrome only.
- Defeat auto-open, the trial (`Trial of the Thumb`) sheet and the slay/humiliation cinematic → re-focus-on-return path (`[verdictSheetOpen, Boolean(fatalityCine)]`) were not exercised in a browser; only victory was. They share the same container/effect, and the cinematic path is source-read only.
- Escape-while-focus-is-on-a-thumb, Escape with `battleFullscreen` off (sheet not mounted), and the "focus fell to `<body>` after a just-disabled thumb" guard were not individually driven; the trap/return effects cover them by source reading only.
- The combined E2E green and full `npm test` 0-fail acceptance were not achieved: combined 0/4 (CDP 1006 / chrome exit 0, listed above) and final `npm test` 260/261 with `assetProvenance.test.ts` failing on peer-modified GLBs (and a transient `madchenOperations.test.ts` failure during a concurrent engine rewrite, passing standalone afterwards). `node scripts/test-parity.mjs` was not run.
- No human visual review of the sheet's new heading/close row, and no measurement on non-Chrome browsers or at other viewports.

Read-only note: no app/tests/git changes were made by this closing pass; only file `docs/gamedev-team/wave-100/01-verdict-dialog-a11y.md` is this report. The scoped edits listed under Verdict were already in the working tree from the earlier attempt of this task, and `scripts/test-parity-manifest.json` was not touched.
