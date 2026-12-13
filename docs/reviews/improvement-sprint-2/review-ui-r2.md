# Review round 2 (UI) — O1 repair on current bytes

> **Task:** t14 (review round 2) · **Reviewer:** verifier · **Reviewed task:** t5 · **Repair:** t13
> **Date:** 2026-12-13 · **Tree:** `git log -1` = `d6a205c`; reviewed UI bytes = `src/App.tsx` and `src/components/PolityView.tsx` as last written at 03:48:08 by t13.
> **Verdict: PASS** — the O1 repair is complete on the current bytes and introduced no regression. **No findings.** No revision required.
> **Rules:** I did not write t5 or t13; product code is read-only. This report is the only file this task wrote. Findings closed by t10 are not reopened; only O1 and the delta it touched are re-judged.

---

## 1. What changed since round 1 (delta only)

Round 1 (`review-ui-r1.md`) finding **O1**: the mandated census-audit sentence and the rite's audit line hardcoded `200 DA` while every other displayed mechanic value was imported. t13 claims a single repair: import `CENSUS_FINE_CAP` and interpolate it in both places.

**The delta is exactly that, and nothing else.**

| File | Delta | Anchor |
| :--- | :--- | :--- |
| `src/App.tsx` | `CENSUS_FINE_CAP` added to the existing `censusEngine` import block (+1 line) | `:22` |
| `src/App.tsx` | the rite's audited-filing line now interpolates `${CENSUS_FINE_CAP}` instead of the literal | `:2439` |
| `src/components/PolityView.tsx` | `CENSUS_FINE_CAP` added to the existing `censusEngine` import block (+1 line) | `:75` |
| `src/components/PolityView.tsx` | the fixed sentence under the docket now renders `{CENSUS_FINE_CAP} DA` after `up to{' '}` instead of the literal | `:2596-2598` (value at `:2597`) |

**Proof the delta is minimal (not a re-read of the whole feature):**

- Diff hunk geometry vs round 1 is identical, shifted only by the two import lines: App `@@ -17,6 +17,15 @@` (was `+17,14`) and `@@ -2418,6 +2427,89 @@` (was `+2426,89`); PolityView `@@ -70,6 +70,21 @@` (was `+70,20`), `@@ -180,6 +195,10 @@` (was `+194,10`), `@@ -351,6 +370,8 @@` (was `+369,8`), `@@ -2464,6 +2485,8 @@` (was `+2484,8`), `@@ -2472,6 +2495,124 @@` (was `+2494,124`), `@@ -5059,22 +5200,140 @@` (was `+5199,140`). Every hunk's *added/removed counts are unchanged*; only the two import lines are new and the two strings are same-line rewrites.
- Working-tree stat: `src/App.tsx` +92 (was +91), `src/components/PolityView.tsx` +289/−15 (was +288/−15) — one added line per file.
- `src/game/censusEngine.ts` (where `CENSUS_FINE_CAP = 200` lives, `:61`) and `src/game/damnatioEngine.ts` were last written at 02:32 (t3); only the two UI files and `impl-ui.md` carry t13's 03:48 mtime. No engine, server, schema or dependency change is part of this repair.
- Concurrent changes to `docs/*.md` and `src/game/docParityRegistry.test.ts` after round 1 are outside the two UI files, outside the t13 delta and outside this review's scope; the gates below include them, and neither file affects the rendered UI.

---

## 2. Verification of the O1 repair

### 2.1 Import and interpolation in both mandated strings

- `CENSUS_FINE_CAP` is imported in both files (`App.tsx:22`, `PolityView.tsx:75`) from `censusEngine` — one engine constant, one owner, no duplicated number.
- The docket's fixed sentence now reads (source, `PolityView.tsx:2596-2598`):
  `A doubtful declaration is audited one cycle after it is filed: a fine of up to {CENSUS_FINE_CAP} DA, a mark of suspicion, and one class struck from your name. A gated seat may be vacated, but every office you have held stays unlocked.`
- The rite's audited-filing line now reads (`App.tsx:2439`):
  `This filing is doubtful enough to be audited one cycle later: a fine of up to ${CENSUS_FINE_CAP} DA, a mark of suspicion, and one class struck from your name.`
- No other `up to … DA` copy exists in either file (`grep -rn 'up to'` returns exactly these two lines). There were exactly two places the literal lived; both are repaired.

### 2.2 Rendered output on the current build (independent browser probe)

A fresh headless-Chrome run (`/tmp/s2-r2-probe.mjs`, exit 0) booted the production build of the current bytes, seeded the same cycle-10 / heat-40 / `civis` campaign as the round-1 probe, and read the DOM:

- Docket sentence renders exactly `… a fine of up to 200 DA, a mark of suspicion, and one class struck …` — single spaces, no `up to DA`, no double space; the probe asserts the exact substring and rejects spacing defects.
- Opening the **audited low filing's** rite (the branch that uses App's audit line) renders exactly `This filing is doubtful enough to be audited one cycle later: a fine of up to 200 DA, a mark of suspicion, and one class struck from your name.` — the interpolation does not change the copy.
- `driver.assertNoBrowserErrors('review-ui-r2')` clean: no console errors, exceptions or WebGL errors.

### 2.3 Wording, labels, testids and gating reasons unchanged

- **Panel text is byte-identical to the round-1 capture.** The full `section[aria-labelledby="lustrum-heading"]` innerText from the round-1 probe (`/tmp/s2-review-ui.log`) and from this run (`/tmp/s2-r2-ui.json`) compares **identical** (diff empty). Every card label (`Honest/Low/High professio`), value, class, *tributum*, per-filing verdict, standing line and the fixed sentence is unchanged.
- **Sanction section unchanged.** The round-2 capture's first 1,100 characters (the round-1 capture was truncated at 1,100 by its logger) are a byte-identical prefix; the remainder is the fourth target row plus the visible office refusal. The `The Archive's Sanction` heading, badge, rule line, target rows, `INFLUENCE` values, `STRIKE THE NAME · 150 DA` buttons and the four target-naming `aria-label`s are identical (`… from the archive (150 DA)`).
- **Gating reasons unchanged.** They come from `damnatioEligibility` (engine untouched at 02:32); the component still renders `target.reasons[0]` as visible text and on `title` (`PolityView.tsx:5272-5274`). The round-2 probe re-rendered the `civis` refusal: all four strike buttons disabled, the office sentence present.
- **Once-per-cycle reason unchanged.** It is the engine's `'The Chancery will not strike twice in one cycle.'` (engine untouched); the component only prints `reasons[0]`. No UI copy or logic around it changed.
- **No `data-testid` touched:** `git diff -U0` on both files contains zero `data-testid` occurrences; no existing button label, form id or wrapper class was renamed, and the E2E-sensitive copy (Chronicle entries, nav labels, save/load) is untouched by the delta. The t7 E2E result remains representative of everything E2E asserts.

### 2.4 No remaining hardcoded census/*damnatio* mechanic value in the touched blocks

- Scoped numeric scan of the census panel and the *damnatio* section (`PolityView.tsx:2498-2615` and `:5200-5320`, excluding class names/attributes) finds **no** displayed mechanic literal: only the clause refs `§5.3` / `§14.2` and a code comment remain.
- The App handlers (`App.tsx:2427-2515`) contain no numeric mechanic literal besides the imported constants: assessed/declared/*tributum*/personal debt/standing/influence/Opposition/cycle all come from the docket, the preview or `censusTierWord`; the fine cap and audit threshold are imported; `DAMNATIO_*` are imported.
- `CENSUS_FINE_CAP` value (`censusEngine.ts:61`) is `200`, so the rendered strings are unchanged by the repair — the change is drift-proofing, not a player-visible rebalance.

### 2.5 No raw heat / class integer / `witnessHash`

- Grep of both components shows `heatAfter` only as an argument to `censusTierWord()` or in the `>= CENSUS_AUDIT_THRESHOLD` comparison; `censusClass` only as an argument to `censusClassLabel()`; `witnessHash` appears nowhere.
- The panel innerText is identical to round 1, which was verified to contain no `heat` word and no standalone `40`; the sanction section does not render the seal. No regression.

---

## 3. Gates re-run on the current tree

Commands run from the repo root at 03:48–03:49; log `/tmp/s2-r2-gates.log`.

| Gate | Command | Exit | Observed |
| :-- | :--- | :--: | :--- |
| Lint | `npm run lint` | **0** | `tsc --noEmit`, no diagnostics (`LINT_EXIT=0`) |
| Unit suite | `npm test` | **0** | `tests 958 · pass 958 · fail 0` (`TEST_EXIT=0`) |
| Build | `npm run build` | **0** | 161 modules transformed, `dist/index.html` written, `built in 1.27s`, only the pre-existing >500 kB advisory (`BUILD_EXIT=0`) |

`HEAD` remains `d6a205c`; `package.json` is untouched; no commit/reset/stash was made by the repair or this review.

---

## 4. Regression check against the round-1 UI verdict (t10)

Everything t10 approved remains valid on the current diff:

- **Docket:** same panel, same engine payloads (`censusDocket`/`CensusDocketOption`), same three real buttons with `tabIndex 0` and resolving `aria-describedby`, same per-filing audit verdict, same Latin-only class labels and word-only heat. Only the cap token in the fixed sentence changed.
- **Rite:** unchanged two-step (`ARM_DELAY_MS`), one-shot (`firedRef`), Esc-inert, focus-trapped behaviour; the census and *damnatio* previews are still built from engine payloads; only the census audit line's cap is interpolated.
- **Gating:** sub-tabs still from `getAllowedPolitySubTabsForStage`; census still requires the due/vetting path; *damnatio* still shows the first engine reason as visible text; no shortcut or `data-testid` change.
- **Preview truthfulness:** the *damnatio* preview (erased headlines, retained Witness Chain + cycle, standing/Opposition before → after, consequence diff) is untouched; the census docket still shows the bill and the delayed consequence before commitment.

The round-1 observations O2 (threshold comparison in the UI), O3 (`currentClass` semantics), O4 (disabled-reason association), O5 (toast-in-updater precedent) and O6 (heat-only verdict on an ended campaign) are **not reopened**: they were non-blocking in round 1, are unchanged, and are outside the O1 repair.

---

## 5. Residual risk

1. **Copy remains untested by the repo suite.** The interpolation is verified by this one-off browser probe in `/tmp`, not by an in-repo assertion; future edits to the sentence or the rite line could still drift. (Same residual risk as round 1; it is why the repair matters.)
2. **Rendered output is identical today** because `CENSUS_FINE_CAP` is 200; the value of the repair is future-proofing. If the cap is rebalanced, both the docket sentence and the rite's audit line now move together, but the guides' prose ("a fine of up to 200 DA" in `docs/gameplay-complete-guide.md`) and the parity row must be moved in the same change — that is a docs-plus-parity obligation, outside the UI surface.
3. **No E2E re-run** was performed for this two-string delta (E2E takes ~25 min and asserts nothing on the new copy); the E2E-sensitive labels/testids are proven unchanged by the diff and the t7 run. The lint/test/build gates above are green on the current bytes.

---

## 6. Verdict

**PASS.** `CENSUS_FINE_CAP` is imported and interpolated in both places the mandated sentence renders (docket `PolityView.tsx:2596-2598`, rite `App.tsx:2439`), the rendered wording is otherwise byte-identical to round 1, no other displayed mechanic value is hardcoded in the touched blocks, heat/class/`witnessHash` remain unrendered, gating and once-per-cycle reasons are unchanged, and lint/test/build are green on the current bytes. **O1 is closed; no new finding; round 1's PASS stands.**
