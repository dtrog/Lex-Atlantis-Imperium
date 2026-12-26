# Wave 119 — Zersetzung Officer: the eleven voices now run through jungeStrike

**Seat 14 · Zersetzung officer · engine owner.**
`src/game/jungeTargetOps.ts` (signature, `'zersetzung'` branch, outcome), the three Jungen engine tests whose
old flat-40 assumptions were re-derived, and the new `src/game/jungenZersetzung119.test.ts`.

## Verdict

**PASS for the engine lane — the eleven-technique Zersetzung duel is now the live Junge Zersetzung path behind
`jungeStrike(..., 'zersetzung')`, and no second charge, old 60 DA price or flat trauma remains reachable.**

The public signature is now `jungeStrike(campaign, heirId, targetId, method, techniqueId = 'simple_sabotage',
gangBrotherId = null)` (`src/game/jungeTargetOps.ts:431-438`). After the heir, enrolment and graduation guards the
function branches `if (method === 'zersetzung')` (`src/game/jungeTargetOps.ts:451`) straight to `resolveZersetzung`
(`src/game/jungeTargetOps.ts:455`) and returns the resolver's message plus the full `ZersetzungRoundOutcome` on
`outcome.zersetzung` (`src/game/jungeTargetOps.ts:456-475`, type at `src/game/jungeTargetOps.ts:172`). A resolver
refusal is returned by reference with no outcome; a landed or slipped round is `ok: true` exactly as the resolver
decided. The torture path below the branch is the old code, untouched (`src/game/jungeTargetOps.ts:478-599`).

## Evidence inspected

**Brief and contract**

- `docs/gamedev-team/wave-119/00-brief.md:15-28` — the binding engine API contract; `:51` — the report contract;
  `:55-57` — the checks expected of this seat.
- `docs/gamedev-team/wave-118/00-synthesis.md` via the brief `:7-13` — why the resolver had to become the live path.
- `docs/atlantis-jungen.md:122`, `:139-150`, `:243-277` — the doctrine's Zersetzung, gang, humiliation and
  walking-ghost lines, revisited so the wiring does not drift from the school's description.

**Engine edited by this seat**

- `src/game/jungeTargetOps.ts:110` — `DEFAULT_ZERSETZUNG = ZERSETZUNG_ROUND_TABLE.simple_sabotage`; `:112-141` —
  the method table now carries only labels plus the default technique's headline numbers; `:143-146` —
  `SPOUSE_GRIEVANCE_DELTA` keeps only `torture: 15`.
- `src/game/jungeTargetOps.ts:160-173` — `JungeStrikeOutcome` gains `zersetzung?: ZersetzungRoundOutcome` at `:172`.
- `src/game/jungeTargetOps.ts:355-366` — the doc comment and `applyStrikeSuccess` are torture-only now; the old
  Zersetzung branch, `withAffinity`, `RELATIONSHIP_DELTA` and `ZERSETZUNG_TRAUMA` are deleted (a `grep -rn
ZERSETZUNG_TRAUMA src/` returns nothing).
- `src/game/jungeTargetOps.ts:431-476` — the widened signature, the guards, the Zersetzung branch and its outcome
  mapping; `:478-599` — the unchanged torture path (its `lastStrikeCycle` gate at `:487`, old seed at `:506`).
- `src/game/zersetzungResolver.ts:156-158` — the eleven `ZERSETZUNG_ROUND_TECHNIQUES` rows; `:413-705` —
  `resolveZersetzung`; read, not edited.

**Tests edited or added by this seat**

- `src/game/jungeZersetzung119.test.ts:201-653` — 12 new contract cases (list below).
- `src/game/jungeFairGame.test.ts:198` — new `zTargetWhere` helper; `:375`, `:426` — the two re-derived cases.
- `src/game/jungenCareer.test.ts:257`, `:276` — the trauma case re-derived and the darkness-die case retitled.
- `src/game/jungenProof118.test.ts:299`, `:419` — darkness constants and the cells case re-derived.
- `src/game/jungenUi.test.ts`, `src/components/SchoolStrikePanel.tsx` and `src/App.tsx` — read only to confirm seat-08's
  call shape matches the signature (`src/App.tsx:4003` six-argument Zersetzung call).

## Findings

**F1 — the branch sits after the guards and before the table, so nothing old runs for Zersetzung.**
The heir guard (`:439`), enrolment guard (`:440-442`) and `isGraduatedJunge` guard (`:443-450`) still precede
the branch, so a non-graduate, unknown heir or unenrolled heir never reaches the resolver (`:504-525` proves
the state is returned by reference with no outcome). Everything from the method-table lookup (`:478`) onward is
unreachable for `'zersetzung'`: the old 60 DA was replaced by the default row's `cost: 45` (`:121`), the seed is
the resolver's `${cycle}|${heirId}|${targetId}|zersetzung|${techniqueId}|${attemptsBefore}` and the flat -40 is gone.

**F2 — the outcome carries both the common strike fields and the whole round.**
`outcome.method` is `'zersetzung'`, `roll`/`chance`/`success`/`darknessDelta`/`heatDelta`/`removed` mirror the
resolver (`src/game/jungeTargetOps.ts:461-473`), and `outcome.zersetzung` (`:472`) exposes `humiliationBefore/After`,
`ghost`, `beliefErosion`, `gangTurns`, `riteSealed`, `attemptsBefore` for the UI and for tests.

**F3 — the two-per-target cycle cap and the mind-only target list are the resolver's, not the old gate's.**
A two-attempt citizen (seed index 0 and 1 both below `.74`) lands twice with `attemptsBefore` 0 and 1, the third
attempt is refused with /2 times this cycle/ and the campaign by reference, a different citizen is still strikeable
and `cycle + 1` resets the count (`src/game/jungenZersetzung119.test.ts:332-369`). The old `lastStrikeCycle` gate
(`src/game/jungeTargetOps.ts:487`) remains only for torture, and `jungenCareer.test.ts:276` pins that a Zersetzung
does not block the darkness-die roll while it does block torture on the same target. Pet, beast, spouse,
psychiatrist, prisoner and slave are refused by the resolver with /works on the mind/ and the state by reference
(`src/game/jungenZersetzung119.test.ts:527-570`); a sibling heir is still struck (`:559-568`).

**F4 — the gang and the walking ghost are reachable through the strike, with the numbers the doctrine asked.**
With `gangBrotherId` pointing at an enrolled brother in the striker's own `jungen.gang`, simple_sabotage erodes 10
instead of 8 (round(8 x 1.25)), `gangTurns` is 2, the brother takes 3 darkness (round(10 x 0.25)) while the
striker keeps the full reward, and an enrolled heir outside the gang is refused with /cannot be called/
(`src/game/jungenZersetzung119.test.ts:370-420`). Humiliation 90 plus time_is_a_circle (28, 30 psyche) on psyche 30
gives `humiliationAfter` 100 and `psycheAfter` 0: `ghost: true`, `removed: false`, `committed: false`, the citizen
stays in `autonomousAgents` with `disorder` `Walking ghost` and the `WALKING_GHOST_ACTIVITY` line, `isWalkingGhost`
is true, no Asylum inmate is booked, and further strikes in this or the next cycle are refused with /walking ghost/
(`:421-471`). Psyche 0 with humiliation only 8 instead removes the citizen, books an `asylumInmates` row with
`originKind: 'citizen'` and disorder `Zersetzung trauma`, and leaves a `remains` body (`:472-503`).

**F5 — a slip spends the technique's price and fail heat, and moves nothing else.**
hiring_actors (cost 95, chance 0.48) on a seed on the slipping side returns `ok: true`, `success: false`, the
price is debited once, heat rises by 6, darkness/psyche/humiliation/ledger/deed stay put, a failed strike operation
is recorded and `attemptsBefore` counts the slip (`src/game/jungenZersetzung119.test.ts:297-331`).

**F6 — named techniques use their own rows, not the default's.**
time_is_a_circle costs 85 at 0.52 chance and takes 30 psyche / 28 humiliation; intimidation costs 50 at 0.72 and
takes 10 / 8; dead_bird (14 erosion) moves fear +2 and resentment +1 and leaves trust alone with 16 psyche and 20
humiliation (`src/game/jungenZersetzung119.test.ts:259-296`). The eleven rows are all present with positive cost,
chance, psycheHit, humiliation, beliefErosion and description (`:591-615`).

**F7 — torture is byte-for-byte the old flow.**
A landed torture keeps the old seed `${cycle}|${heirId}|${targetId}|torture|junge_strike` (`:616-638`), pays 90 DA,
removes the victim and sets no `outcome.zersetzung`. The two `spec.id === 'zersetzung'` conditionals left inside
the torture path (`src/game/jungeTargetOps.ts:525`, `:565`) are unreachable now because `spec.id` can only be
`torture` there; they are harmless but could be deleted in a later tidy.

**F8 — the old tests were re-derived on the new contract, not weakened.**
`jungeFairGame.test.ts` now seeds Zersetzung with the resolver seed through `zTargetWhere` (`:198`), asserts the
simple_sabotage numbers (8 psyche, 6 humiliation, trust -1 only, 45 DA, +10 darkness, +8 heat) and turns the pet
case into a mind-only refusal. `jungenCareer.test.ts` now expects 8 psyche, 6 humiliation and the +6 consort grief
(`:257`). `jungenProof118.test.ts` reads darkness from `ZERSETZUNG_DARKNESS_REWARD` and turns prisoner/slave
Zersetzung into refusals while torture on them still lands (`:419`).

**F9 — out of scope and still open from Wave 118.**
The 20-40 line street duel dialogue, the citadel-camera stage, the office `applyZersetzung`
(`src/game/propagandaEngine.ts:396-577`) and balance tuning were not touched. The resolver's eleven techniques are
now reachable in the engine, but there is no citadel cinematic caller yet: the 3D Zersetzung room and the office
writers remain the Wave-2 seam described in `docs/gamedev-team/wave-118/14-zersetzung-officer.md:66-70`.

## Wave-2 task

### W2-ZERSETZUNG-119-01 — Put the eleven-technique Zersetzung duel on the citadel camera and route the office writer through the same resolver

Stage a landed or slipped `resolveZersetzung` round in the walkable 3D citadel: a camera cut to the target that
plays the chosen technique's humiliation, the gang brother standing with the striker, and the walking-ghost /
Asylum ending, reusing the arena's cinematic transition and the Landmark camera seam. In the same wave make the
office `applyZersetzung` in `src/game/propagandaEngine.ts` delegate to the resolver so there is one writer and one
ledger for all eleven techniques, and add the missing `zersetzungRecords` reader to the in-app viewer.

## Confidence

**High** that the engine contract is met: the branch is after the three guards and before the table
(`src/game/jungeTargetOps.ts:439-476`), the full resolver outcome rides on `outcome.zersetzung`, and the torture
path is unchanged. Green on the last run: 13 focused test files, 168 cases, 0 failures — `jungeFairGame` 14,
`jungenBoardUi` 17, `jungenCareer` 10, `jungenEngine` 11, `jungenMissionBoard` 20, `jungenOperations` 16,
`jungenPalette` 13, `jungenProof118` 7, `jungenStage` 4, `jungenStory` 16, `jungenUi` 11, `jungenZersetzung119` 12,
`zersetzungResolver` 17 — and `./node_modules/.bin/tsc --noEmit` exited 0 with all seats' files in place.
**Medium** on runtime play feel: no browser or click path was driven here, so the UI's six-argument call and the
toast rendering remain Unverified in this package. **High** that Zersetzung no longer charges twice or applies the
flat -40: those code paths are deleted and the new test pins `riteSealed: false`, `darknessDelta: 10` and
`dinarii` minus exactly 45 on an all-rites-sealed graduate.

**Read-only footer — files changed by this seat:** `src/game/jungeTargetOps.ts`, `src/game/jungeFairGame.test.ts`,
`src/game/jungenCareer.test.ts`, `src/game/jungenProof118.test.ts`, `src/game/jungenZersetzung119.test.ts` and
this report. No app UI file, doctrine, README, LEARNINGS, manifest, synthesis or other seat's report was edited.
No app/tests/git changes beyond those five source files; no git commit. `src/game/zersetzungResolver.ts` was read
and left unchanged. **Unverified** items are limited to the runtime UI click path and the cinematic staging, which
are out of this lane's scope.
