# Wave 120 — Zersetzung Officer: the rank gate and the strike-awarded gang share

## Verdict

**PASS — engine lane only. F9 and F8 are closed in `src/game/zersetzungResolver.ts`; the 119 suite is untouched and still green, a new five-case 120 suite pins the contract, and `npx tsc --noEmit` exits 0.**

- **F9** — `resolveZersetzung` now enforces `isGraduatedJunge(heir)` itself, immediately after the enrolment guard and before the technique lookup: an enrolled non-graduate is refused by reference (state === input, `outcome` undefined) with the `Junge · Elite rank` sentence `jungeStrike` already used (`src/game/zersetzungResolver.ts:426-433`).
- **F8** — the gang brother's share is now `round((afterStrikeDark − beforeDark) × 0.25)`, where the difference is the darkness the strike itself added, read after `addJungenDarkness(..., ZERSETZUNG_DARKNESS_REWARD)` and before `performJungenRite` (`src/game/zersetzungResolver.ts:503-509`); it is paid at `src/game/zersetzungResolver.ts:657-662`.
  - Sealed Elite: `darknessDelta 10 → gangDarkness 3` (unchanged); legacy graduate: `28 → 3`, not 7; the striker keeps the full round delta.
- **Tests** — `src/game/jungenZersetzung120.test.ts` 5/5; `src/game/zersetzungResolver.test.ts` 17/17; `src/game/jungenZersetzung119.test.ts` 12/12; 14 focused Jungen files, 174 cases, 0 fail.
- **No blockers.** Two transparency notes for the lead sit in F7 (a test fixture outside the ownership table) and F8 (a stale 119 formula, left untouched).

## Evidence inspected

- `docs/gamedev-team/wave-120/00-brief.md:9-10` (F8/F9 statements), `:14` (committed cross-heir case), `:16-20` (binding engine contract), `:50` (report contract), `:54` (seat-14 checks).
- Guard chain: `src/game/zersetzungResolver.ts:421-425` (heir + enrolment refusals), then the new rank gate `:426-433`, before `const effect = ZERSETZUNG_ROUND_TABLE[techniqueId]` at `:434`.
- `isGraduatedJunge` at `src/game/jungenEngine.ts:131-133`; rank label `Junge · Elite` at `src/game/jungenEngine.ts:135-138`; the pre-existing production gate and identical message in `jungeStrike` at `src/game/jungeTargetOps.ts:444-450`.
- Constants in force: `ZERSETZUNG_DARKNESS_REWARD = 10` `src/game/zersetzungResolver.ts:66`; `ZERSETZUNG_GANG_DARKNESS_SHARE = 0.25` `:80`; `ZERSETZUNG_GANG_TURNS = 2` `:76`; `ZERSETZUNG_GANG_EROSION_MULTIPLIER = 1.25` `:78`; `ZERSETZUNG_TARGET_CYCLE_CAP = 2` `:64`; `JUNGEN_DARKNESS_RISE.zersetzung = 18` `src/game/jungenEngine.ts:63`; `JUNGEN_RITE_ORDER` `src/game/jungenEngine.ts:70`.
- Resolver doc comment updated with the Wave 120 rank gate (`src/game/zersetzungResolver.ts:33-36`).
- Suites read before editing: `src/game/jungenZersetzung119.test.ts:370-419` (gang), `src/game/zersetzungResolver.test.ts` (fixture and gang case), and the 119-era Jungen suites whose fixtures feed the resolver.

Commands actually run from the repository root:

```text
./node_modules/.bin/tsx --test src/game/zersetzungResolver.test.ts src/game/jungenZersetzung120.test.ts src/game/jungenZersetzung119.test.ts
  -> pass 3, fail 0  (17 + 5 + 12 cases)
./node_modules/.bin/tsx --test src/game/zersetzungResolver.test.ts src/game/jungenZersetzung119.test.ts \
    src/game/jungenZersetzung120.test.ts src/game/jungeFairGame.test.ts src/game/jungenCareer.test.ts \
    src/game/jungenProof118.test.ts src/game/jungenStage.test.ts src/game/jungenOperations.test.ts \
    src/game/jungenEngine.test.ts src/game/jungenStory.test.ts src/game/jungenMissionBoard.test.ts \
    src/game/jungenBoardUi.test.ts src/game/jungenPalette.test.ts src/game/jungenUi.test.ts
  -> tests 14, pass 14, fail 0  (174 cases)
./node_modules/.bin/tsc --noEmit
  -> no output, exit 0
```

| # | Case in `src/game/jungenZersetzung120.test.ts` | Line |
| :--- | :--- | :--- |
| 1 | F9 refuses an enrolled non-graduate by reference with the `Junge · Elite` wording, before technique or coin | `:247` |
| 2 | F8 legacy graduate + gang: 28 darkness (10 + 18), brother takes 3 not 7, striker keeps 28 | `:286` |
| 3 | F8 sealed Elite + gang still splits 10 into 3, unchanged | `:315` |
| 4 | School-wide cross-heir cap: heir A spends both attempts, graduated heir B is refused `2 times this cycle` | `:338` |
| 5 | Refusals cost no coin and return the state by reference: pet, unknown technique, thin purse, outsider brother | `:387` |

## Findings

**F1 — F9: the rank gate now sits inside the resolver, and it closes the probe hole.** The guard is a single `if (!isGraduatedJunge(heir))` returning `refuse(campaign, …)` at `src/game/zersetzungResolver.ts:428-433`, placed after the enrolment refusal (`:423-425`) and before technique lookup, target lookup and purse — a non-graduate asking for an unknown technique still hears about rank first. The probe in `src/game/jungenZersetzung120.test.ts:263-278` passes `unit: 0.01` (which would land any technique): `ok:false`, `outcome` undefined, `state === c`, message matching `/has not yet earned the Junge · Elite rank/`; dinarii, heir darkness, operation count, target psyche and city belief are unchanged. The same call through `jungeStrike` gives the same message, also by reference (`:280-284`).

**F2 — F8: the share is read from the strike's own award, before the auto-rite.**

- `next = addJungenDarkness(next, heirId, ZERSETZUNG_DARKNESS_REWARD)` at `src/game/zersetzungResolver.ts:503`; `afterStrikeDark` is read from that next state at `:508`; `gangShare = Math.max(1, Math.round((afterStrikeDark - beforeDark) * ZERSETZUNG_GANG_DARKNESS_SHARE))` at `:509` — all before `performJungenRite` at `:515-524`.
- The share is applied at `:657-662`, where `gangDarkness` is measured as the brother's before/after; the striker's `darknessDelta` at `:712` is untouched and remains the full round change including the auto-sealed rite.
- Because the read is the clamped delta, at the 100 darkness cap the award is 0 and the existing `max(1, …)` floor still pays 1. Erosion ×1.25 (`:510-512`), turns (`:715`) and the price are unchanged.

**F3 — legacy graduate with a gang brother: 28 → 3, not 7.** `src/game/jungenZersetzung120.test.ts:286-314` builds an enrolled, graduated heir with an empty rite ledger plus a gang brother, lands `simple_sabotage`, and asserts: `riteSealed:true`; `darknessDelta === 28` (`ZERSETZUNG_DARKNESS_REWARD 10 + JUNGEN_DARKNESS_RISE.zersetzung 18`); striker +28; `gangDarkness === 3` and `notEqual` to `round(28 × 0.25) = 7`; brother +3; `beliefErosion === 10` (`round(8 × 1.25)`); `gangTurns === 2`; one price, 45 DA (`dinarii === s.dinarii − 45`).

**F4 — sealed Elite with a gang brother: unchanged.** `src/game/jungenZersetzung120.test.ts:315-337`: all four rites sealed → `riteSealed:false`, `darknessDelta === 10`, `gangDarkness === 3`, striker +10, brother +3. A second, solo strike of the same Elite returns `gangDarkness 0` and `gangBrotherId null`. The Wave 119 gang case (`src/game/jungenZersetzung119.test.ts:408-411`) was not edited and is still green (3).

**F5 — the two-attempt cap is committed as a school-wide, cross-heir case.** `src/game/jungenZersetzung120.test.ts:338-386`: heir A lands the same target twice (`attemptsBefore` 0 then 1, both seeds verified before the strikes), `zersetzungAttemptsThisCycle === 2`, dinarii down twice 45 = 90; graduated heir B then calls the same target through `jungeStrike` (refused `/2 times this cycle/`, `state` by reference, `outcome` undefined, no coin) and directly through `resolveZersetzung(..., 'intimidation', {unit: 0.01})` (same refusal, same reference); a fresh target still lands for heir B and is charged (total −135); bumping `cycle` resets the count to 0.

**F6 — refusals cost no coin and never mutate the input.** `src/game/jungenZersetzung120.test.ts:387-414`: pet target (`/works on the mind/`), unknown technique `'arson'`, a 10 DA purse (`/needs 45 DA; you have 10/`) and an enrolled graduate outside the gang (`/cannot be called/`) each return `ok:false`, `state` by reference, `outcome` undefined; the thin-purse input still has 10 DA and the original campaign is unchanged. F9's non-graduate refusal is also checked for no coin, no darkness, no operation, no psyche and no belief movement (`:269-273`).

**F7 — the pre-existing resolver fixture had to be graduated (flagged for the lead).** After F9 landed, 14 of 17 cases in `src/game/zersetzungResolver.test.ts` failed because its fixture enrolled `heir_j`, `heir_g` and `heir_h` without graduating them. I marked enrolled heirs graduated in the fixture (`src/game/zersetzungResolver.test.ts:131-134`, used at `:140`), which is the resolver's own test file rather than the two files named in the ownership table — recording it here openly. The gang case was re-derived: striker's 28 stays (`:424-425`), `gangDarkness` and the brother's gain are now 3 (`:426-427`), plus an explicit `darknessDelta === 28` assertion; no prior assertion was weakened.

**F8 — wiring notes and residual risk.**

- (a) `src/game/jungenZersetzung119.test.ts:408` still asserts `gangDarkness === Math.max(1, Math.round(z.darknessDelta * ZERSETZUNG_GANG_DARKNESS_SHARE))`; it passes only because that fixture is the sealed Elite (`darknessDelta 10`). The expression is now a stale formula — it would predict 7 for a legacy graduate — and was left untouched per the brief's `keep existing 119 assertions`; the lead and red-team should know before anyone copies it.
- (b) No production file other than the resolver changed here: the `jungeStrike` zersetzung branch (`src/game/jungeTargetOps.ts:451-475`), its result mapping at `:456`, App wiring and the torture path were not touched this wave. The torture path is pinned by `src/game/jungenZersetzung119.test.ts:616` and passed.
- (c) No browser, stage or E2E run was made from this lane: the citadel display of technique and gang lines and the click path remain **Unverified** here (seat-08 / seat-10 own them).
- (d) Focused runs only; the full `npm test` and the wave-wide gate were not run in this lane.

## Wave-2 task

### W2-ZERSETZUNG-120-01 — Make the citadel stage play the chosen technique, the gang brother and the walking-ghost ending in the walkable 3D world

Join seat-08's worldStageDirector display fields (`techniqueName`, `gangBrotherName`) to the resolver outcome so the walkable 3D citadel plays a Zersetzung strike like the arena: the camera cuts to the target, the banner names the chosen technique and any gang brother, and a landed strike shows the humiliation gauge and the walking-ghost state the doctrine describes (`doctrine/atlantis-jungen.md:270-277`). The engine already emits every value — `techniqueName`, `gangBrotherId`, `humiliationAfter`, `ghost`, `removed` at `src/game/zersetzungResolver.ts:686-720` — so the task is to consume them on the world-stage camera and prove the click path in a browser run, not only by a source assertion.

## Confidence

- **High** on the engine contract: guard placement, F8 arithmetic and the cross-heir cap are asserted by executed tests — 14 focused files, 174 cases, 0 fail — and `npx tsc --noEmit` exits 0 with no diagnostics.
- **Medium** on the surroundings: no browser/E2E proof ran here and the citadel stage's display of the technique and gang lines is Unverified; seat-08 and seat-10 own that surface.
- **Residual risk:** the stale 119 formula above stays green only because its fixture is the sealed Elite; a red-team probe on a legacy graduate would expose it if anyone copies that expression.

**Read-only footer — files changed by this seat:** `src/game/zersetzungResolver.ts` (F9 rank gate, F8 gang share read), `src/game/zersetzungResolver.test.ts` (fixture graduated for F9, gang share re-derived 7 → 3), new `src/game/jungenZersetzung120.test.ts`, and this report. No App, UI, E2E, README, LEARNINGS, manifest, synthesis or other seat's report was edited; no git commit.
