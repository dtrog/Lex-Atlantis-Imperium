# Wave 97 — Lead close-out (team `lex-atlantis-wave-97`)

**Date:** 2026-12-24 (Europe/Brussels) · **Lead:** captain · **Team:** 8 members (historian, red-teamer, psychologist, machiavellian, documentary-writer, game-dev-lead, engineer, verifier), 11 tasks · **Approved by the user from the pre-run review UI at 04:46.**

## Verdict

**PASS — the three accepted items shipped, were independently verified, and passed review after two repair rounds.** The team ran the full cycle: five doctrinal reviews → synthesis (≤3 accepted items) → implementation → verification → review. Verification attempt 1 returned NEEDS REVISION (V97-01..V97-04); the engineer's repair round 1 closed them and verification attempt 2 returned **PASS**. Review attempt 1 returned NEEDS REVISION (one finding, R-01, test-only); the engineer's repair round 2 closed it and review attempt 2 returned **PASS**. The wave is closed with the lead gate PASS (9 reports, 0 issues, parity PASS) on HEAD `e14e93d` plus the uncommitted repair-round 1–2 working-tree edits.

## Wave-2 task

No new Wave-2 task is opened by this close-out: all three accepted items are closed by a PASS verification and a PASS review. Remaining candidates stay deferred for a future wave (see "Deferred" below); none is accepted here. The next team wave is not staged.

## What shipped (3 accepted items)

1. **W2-PSY-97A — the obeyed mercy chant pays.** `VERDICT_MERCY_CHANT_SATIETY = 8` (`src/game/verdictMemory.ts:38`); `verdictPayout` (`:183–186`) uses it when `choice === 'spare' && chant === 'spare'` → satiety 8, chantFavour 6, **favour 14 > humiliate 12 > slay 10**; ladder and streak untouched. Spare tooltip (`src/components/CombatArena3D.tsx:7585`). `verdictMemory.test.ts` 12 cases incl. the strict-maximum loop (`:312–331`) over 9 `recentChoices` histories (`[]`, humiliate×1–3, slay×1–3, spare, spare spare); the loop was added in repair round 2 (R-01). E2E `tests/e2e/arena-humiliation.mjs:578–586,642–648` bout-5 spare conditional. Docs: `docs/arena-humiliation-verdict.md:16`, `docs/arena-breeding-gambling.md:269,274`.
2. **W2-VOICE-97-01 — one verdict, one voice.** The poster death word is **MORS** (never `FATALITY`), banner and praeco agree; prose receipt (header MORS/HUMILIATION/MERCY, obeyed/refused/sated/crowd prose lines) with all `data-*`/testids kept (`CombatArena3D.tsx:7673–7720`); rubber-chicken crowd line is a shout (`arenaHumiliation.ts:29`); `FIRST_BLOOD_VERDICT_LINES` no longer start with their label word (`strategyEngine.ts:4830–4833`); new `src/game/voiceProse.test.ts` (4 cases / 18 assertions, T4/T6/T7). E2E pins re-pointed in `arena-fatality.mjs:247–258` and `arena-humiliation.mjs`; three arena docs updated.
3. **W2-MACH-97-01 — the Patron's Thumb.** Patron condition `'verdict'` + `requiredVerdict` (`src/game/types.ts:1255–1258,1280–1286`); `PATRON_DEFIANCE_FAVOR = 4` (`arenaPatronage.ts:32`); seed-only rarer draw (1 in 4) + `requiredVerdict` (`:250–255`); fail-closed evaluation (`:316–341`); refused named thumb −4 vs ordinary failure −2 (lapse still −2) (`:367–384`); condition line (`:392–412`); season sanitizer/settlement (`arenaSeason.ts:194–202,286,1280–1285,1345,1358–1365`); board "refused −4" (`ArenaSeasonBoard.tsx:396–400`). Tests: `arenaPatronage.test.ts` 14→17, `arenaSeason.test.ts` 44→46; docs `arena-breeding-gambling.md:620,629`.

## Repair history

- **V97-01 (High, blocking):** the 4-letter MORS poster measured 397×111/391×109 px at 1440×900 under `tests/e2e/arena-fatality.mjs:259`'s 500×80 floor (font-size left at the old FATALITY scale). **Fixed** with a length-aware cap: HUMILIATION keeps `min(9.6vw, 11vh, 156px)`, MORS gets `min(22vw, 19vh, 280px)` (`CombatArena3D.tsx:5812–5817`); font-size pin updated (`arenaVerdictCamera.test.ts:349`). Green fatality E2E measured MORS **570×157**, opacity 1 (verifier), 562×155 (engineer). The E2E assertion was not weakened.
- **V97-02 (Medium):** `docs/arena-realtime-theatre-and-fatality.md:57` refreshed from the green run. **Closed.**
- **V97-03 (Medium):** `05-implementation.md` got the required gate headings (`Verdict`, `Wave-2 task`, `Confidence`), the pre-change red-probe record, and the "Repair round 1" section. **Closed** (`wave:check ... --no-parity` PASS).
- **V97-04 (Low):** the wider parity-manifest refresh (also arenaAudio, arenaFinisher, arenaHumiliation, arenaPropaganda rows; 2 renamed caseNames) was **acknowledged** by the lead — it mirrors the committed tree; parity green.
- **R-01 (Medium, test/report only):** the brief's strict-maximum loop over `recentChoices` was missing from `verdictMemory.test.ts`. **Fixed** in repair round 2: loop inside the existing W2-PSY-97A case (`:312–331`, 9 histories × 4 assertions), `SpectacleVerdict` imported (`:31`), `05-implementation.md:41` corrected, and only the `verdictMemory.test.ts` manifest row + baseline refreshed (**261→265**, baseline **25276→25280**; cases still 12). Review attempt 2 PASS.
- **Accepted without change:** R-02 wider refresh; R-03 `CONDITIONS` literal untouched (pinned verbatim by `docParityArena.test.ts`; `VERDICT_CONDITION` added separately); R-04 humiliation E2E held red by another stream's uncommitted `skinnedCastAnimation.ts` edit — not a Wave-97 defect.

## Verification (lead, final tree)

| Check | Result |
| :-- | :-- |
| `npm run lint` | exit 0 |
| `npm test` | **261 tests / 261 pass / 0 fail**, duration 14,047 ms (lead run), other runs 12.3–22.0 s |
| `npm run test:parity` | **PARITY OK** files=261 raw=25280/25280 lexical=25280/25280 nameChecks=2654 missing=0 extra=0 problems=0 |
| `wave:check --wave 97 --implementation --require-synthesis` | **PASS** — 8 reports before this close-out (now 9), 0 issues, parity PASS |
| `npm run build` | exit 0 (verifier 3,865.04 kB, engineer 3,857.98 kB — concurrent audio edits vary the hash) |
| `arena-fatality.mjs` | exit 0, word MORS, wordBox 570×157, opacity 1, strikeAt 998 |
| `arena-humiliation.mjs` | green at `e14e93d` 05:42 (exit 0, `{"ok":true}`, prose receipts); all post-repair attempts failed on environment transients / the other stream's `skinnedCastAnimation.ts` change — **no Wave-97 receipt assertion failed** (R-04) |
| `smoke:verbs --only arena-fatality-show` | passed (22.3 s) |
| focused unit runs | 10 files 10/10 (verifier); 6 files 6/6 (reviewer) |

Lead re-ran lint, parity, full `npm test`, and the gate above; build/E2E/smoke numbers are the verifier's and engineer's logged runs.

## Manifest / tests at close

- Unit fleet: **261 test files**, `registeredCases` **2,635**, `logicalCases` **2,654**, raw = lexical **25,280** assertion call sites.
- Rows changed this wave: arenaAudio 224→240 / 26→28, arenaFinisher 103→175 / 13→17, arenaHumiliation 18→25 / 3→4, arenaPatronage 102→141 / 14→17, arenaSeason 561→592 / 44→46, verdictMemory 261→265 / 12 cases, new arenaPropaganda 82 / 6, voiceProse 18 / 4.

## Files / tree state

- Wave-97 source/tests/docs landed in commit `e14e93d` (by the working session); repair-round 1 and 2 edits remain **uncommitted**: `src/components/CombatArena3D.tsx`, `src/game/arenaVerdictCamera.test.ts`, `src/game/verdictMemory.test.ts`, `docs/arena-realtime-theatre-and-fatality.md`, `docs/gamedev-team/wave-97/05-implementation.md`, `scripts/test-parity-manifest.json`.
- Reports: `01-historian.md` … `05-documentary-writer.md` (reviews), `00-synthesis.md` (brief), `05-implementation.md`, `06-verification.md`, `07-review.md`, this close-out.
- Parallel streams also have uncommitted edits in the worktree (`skinnedCastAnimation.ts`, `arenaAudio.ts`, `audio.ts`, `musicEngine.ts`, screenshots, art assets) — not touched by this team.
- No commit was made by the lead.
- `agent_teams_delete` archives the team after closure.

## Deferred (from the wave-97 synthesis; not accepted this wave)

HIST-97-01/02, RT-97-02 (satiety ladder bypass), RT-97-03 (stagger), RT-97-04 (chant precedence), RT-97-05 (history sanitizer test), PSY-97-02/03, MACH-97-02, VOICE-97-02, DW-07; plus older candidates W2-ANIM-MOTION-PROOF-02, W2-VERDICT-POSTER-LIVE-01, W2-ARENA-CONTACT-PROBE-01, W2-PARITY-96-01.

## Open / caveats

- **R-04 owed:** one clean `arena-humiliation.mjs` run on a quiet tree after the concurrent `skinnedCastAnimation.ts` root-motion change settles — that owner must re-verify. At `e14e93d` the script was green (05:42).
- E2E evidence is owner/verifier-run headless Chrome (not a live listening/visual review); the verifier's passing humiliation run predates the repair edits and the concurrent stream change.
- The lead did not re-run E2E or build; the values above are from the reported runs.

## Confidence

**High** on the static gates re-run by the lead (lint 0, 261/261 tests, parity 25,280/25,280, gate PASS), on the three-item acceptance as probed/unit-tested, and on the review's PASS. **Medium** on the E2E evidence (headless, environment-sensitive, one E2E currently red from an unrelated concurrent edit). **Unverified** items are named above rather than claimed.
