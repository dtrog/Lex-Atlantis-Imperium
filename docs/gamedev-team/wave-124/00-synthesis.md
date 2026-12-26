# Wave 124 — Synthesis: the Concilium seal outranks the Trait Standard

*Lead-solo implementation wave, 2026-12-25 (goal round 7). No seats were dispatched: the standing instruction is that team waves are review-only and named by role. One owner of every file here: the lead.*

## Verdict

**PASS — an enrolled Junge is now sealed from the Trait Standard.** `isJungenSealed` guards the standard's verdict, its unfit list and its four dispositions: the sealed boy is not UNFIT, is not listed, and cannot be terminated, enslaved, purge-listed or branded to the orphanage while the Jungen hold him. The heir card prints `SEALED — Concilium Umbrae`; the eugenics panel names the sealed Jungen. New `src/game/jungenEugenicsGuard.test.ts` (8 cases) pins it, and all 295 suites pass.

This closes backlog item **W2-EUG-115-02** from the Wave 115 review: *an enrolled Junge still appears in the Trait Standard panel and can be executed / enslaved by the eugenics engine*.

## What landed

### Engine — `src/game/eugenicsEngine.ts`

- **:60 — `isJungenSealed(heir: DynastyHeir | undefined): boolean`** — `Boolean(heir?.jungen?.enrolled)`. The one predicate that says whether the school holds the boy. Doc comment at :54–59.
- **:68 — `isHeirFit`** returns `true` right after the inactive-policy short-circuit: `if (isJungenSealed(heir)) return true;`. The sealed Junge is outside the standard's writ — never UNFIT. Because the card's FIT prompt is gated on `isHeirFit`, the UNFIT designation / ascension confirmations also stop firing for him.
- **:88 — `listUnfitHeirs`** now filters `!isJungenSealed(heir) && !isHeirFit(heir, policy)`; `terminateUnfitLineage` and `sentenceUnfitToOrphanage` loop over that list and so skip the sealed boy.
- **:98–103 — `terminateUnfitHeir`** and **:136–141 — `enslaveUnfitHeir`** return before the `isHeirFit` refusal when sealed: `{ state: campaign, ok: false, message: '<name> is sealed to the Concilium Umbrae — the Trait Standard has no claim on him.' }`. State is returned by reference; no coin, no removal, no slave entry, no plant.

### UI — `src/components/PolityView.tsx`

- **:86** — the engine import gains `isJungenSealed`; **:1061** — `const sealedJungenHeirs = campaign.dynasty.heirs.filter((heir) => isJungenSealed(heir));`.
- **:4886–4892 — heir card** (`data-testid="heir-trait-standard"`): when `isJungenSealed(heir)` it renders `<span ... data-testid="heir-trait-sealed">SEALED — Concilium Umbrae</span>` in `#C6BAA6` instead of the green FIT / red UNFIT span.
- **:5639–5651 — eugenics panel** (after the unfit block, before the closing `</section>`): a `data-testid="eugenics-sealed-jungen"` block listing each sealed boy (`data-testid={'eugenics-sealed-junge-' + h.id}`) as `Junge` or `Junge · Elite` with a `sealed` tag, and the line *An enrolled son belongs to the Jungen. The Trait Standard has no claim on him.* It renders even when no unfit heirs exist.
- No palette token was added; the block uses existing `#C6BAA6` / `#A39887` / `#3B322B` ink colours.

### Tests — new `src/game/jungenEugenicsGuard.test.ts` (197 lines, 8 cases, consolidated runner)

Fixture: `createInitialCampaign`, `chooseEugenicsTraits(withHeirs, ['iron_blooded'], ['benevolent_steward'])`, heirs `heir_fit` (approved), `heir_unfit` (rejected), `heir_junge` (rejected; intellect 10, cunning 10 → meets the Jungen potential), dinarii 10000; `withEnrolledJunge()` = `enrollInJungen(withHouse(), 'heir_junge')`.

1. **:85** the standard lists `heir_unfit` and `heir_junge` before enrolment and only `heir_unfit` after; `isHeirFit` was false before and true after; `isJungenSealed` false → true.
2. **:97** `terminateUnfitHeir` on the sealed Junge is `{ ok:false }`, returns the same campaign object, message matches `/sealed to the Concilium Umbrae/`, no heir lost, no coin gained — while the unsealed unfit heir still terminates.
3. **:110** `enslaveUnfitHeir` refuses the sealed Junge: same state object, no slave, no power plant, no coin, he stands.
4. **:124** `terminateUnfitLineage` removes only `heir_unfit` (`Terminated 1 unfit heir(s).`), +80 DA (one purse, not two); `heir_fit` and `heir_junge` stand.
5. **:133** `sentenceUnfitToOrphanage` brands only `unterkind_heir_unfit`; no `UNTERKIND` carries the Junge's name.
6. **:142** a `graduated: true, trainingCycles: 4` Junge stays sealed (still not listed, terminate refused).
7. **:160** an unenrolled boy the school has not taken is still judged by the standard (listed, terminate ok).
8. **:168** source-level UI assertion: PolityView imports `isJungenSealed`, defines `sealedJungenHeirs`, carries `data-testid="heir-trait-sealed"` and the text `SEALED — Concilium Umbrae`, `data-testid="eugenics-sealed-jungen"`, and the footnote.

### What the guard does not do (limits)

- **The seal is `jungen.enrolled`, nothing else.** It holds for a graduate too (case 6) and there is no un-enrol path in the engine, so no release ceremony was added. An exiled or released Junge would need the ledger changed first.
- **`isHeirFit` now answers `true` for a sealed Junge.** That reads as *outside the standard*, not *fit*; every other caller of `isHeirFit` inherits that reading. (Existing callers were checked: the eugenics / benevolence / bloodline suites stay green.)
- **No new UI wiring beyond the two blocks.** The `unfitHeirs` list is unchanged for everyone else.
- **The UIs are asserted at source level**, not rendered.

## Evidence inspected

- `./node_modules/.bin/tsx --test src/game/jungenEugenicsGuard.test.ts` → `✔ jungenEugenicsGuard.test.ts — 8 cases`; 1 test, 1 pass, 0 fail.
- Seven eugenics-adjacent suites (before the last UI case was added) — atrocityDebt 6, benevolenceEngine 11, bloodlineRegistry 12, eugenicsEngine 6, jungenEugenicsGuard 7, lifeSimEngine 47, madchenBloodRites 18 → 7 files pass, 0 fail.
- `npx tsc --noEmit` → exit 0.
- `node scripts/test-parity.mjs` after `/tmp/refresh-parity.mjs` → `files=295 raw=31111/31111 lexical=31111/31111 nameChecks=3168 caseRows=3168 boundRows=3168 runnableRows=3168 runners=295 missingFiles=0 extraFiles=0 problems=0`, **PARITY OK**.
- `npm test` → **295 files, 295 tests, 295 pass, 0 fail**, 62.6 s.
- `node --test tests/e2e/fleet-manifest.test.mjs` → 3 pass (no e2e file was touched).
- `git status --short` → 81 entries (all previous waves' dirty tree); this wave's tracked changes are `src/game/eugenicsEngine.ts` and `src/components/PolityView.tsx`, plus new `src/game/jungenEugenicsGuard.test.ts`, the refreshed `scripts/test-parity-manifest.json`, this report, README and LEARNINGS.

## Unverified

- **The SEALED label and the sealed-Jungen list have not been seen in a rendered page.** The UI case is a source-level assertion (the same pattern as `eugenicsEngine.test.ts`). No SSR render of PolityView exists in the suite. A browser proof remains closed behind the Chrome 3D hand-off wall (W2-HARNESS-123-01).
- The full `npm test` run reached the 295-file count with the 8th case in place; the seven-suite focused run predates that case by minutes and therefore counted 7 cases in `jungenEugenicsGuard.test.ts`.
- No commit.

## Wave-2 task

**W2-EUG-124-01 — Render the SEALED heir card and the sealed-Jungen list through a real PolityView SSR (or AppDriver) proof, and give the seal an explicit release path** so a returned Junge is judged by the standard again; keep `isHeirFit`'s true-for-sealed reading documented at every call site it reaches.

## Confidence

**High** on the engine guard and the four dispositions (direct unit tests, 8 cases, full suite green). **Medium** on the UI reading: the branch is asserted from source, not rendered. **Low** on the release ceremony: none exists — the seal simply follows `jungen.enrolled`.
