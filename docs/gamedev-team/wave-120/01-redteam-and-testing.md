# Wave 120 — Red-team & testing: independent verification of F8/F9, the duel stage labels, and the browser proof

**Seat 01 · Red-team & testing · read-only verifier.** Timeline `tree-918ebe0909e1971a`, task `m01344`.

## Verdict

**PASS for the landed engine, stage and manifest lanes; the browser proof is PARTIAL — no run printed `JUNGEN_SHADOW_PROOF_OK`, and the Acta whisper and stage chips were never observed.**

F9's graduation guard, F8's strike-only gang share (legacy graduate 28 → 3, sealed Elite 10 → 3), the school-wide two-attempts-per-cycle cap
and the no-coin refusals are implemented as the brief asks and locked by five committed cases (`src/game/jungenZersetzung120.test.ts:247-435`)
plus my own probe. `tsc --noEmit` exits 0; the nine focused files pass 9/9; the full suite is 294/294; the fleet-manifest test is 3/3.
What is not proven: `tests/e2e/jungen-shadow-proof.mjs` (860 lines) and `docs/gamedev-team/wave-120/10-harness.md` (115 lines) landed, and
that report itself declares the browser run PARTIAL (`docs/gamedev-team/wave-120/10-harness.md:9-14`). Runs 120b/120d passed the new palette,
strike ledger and Quick Resume reload, then died on the CDP socket (1006) at the 3D tab click; a fresh-browser hand-off reached the 3D view but
timed out waiting for the Acta board. The root cause was found and the wait order fixed at `tests/e2e/jungen-shadow-proof.mjs:834-837`, not
re-run. The new stage chips (`world-stage-technique`, `world-stage-gang`) are asserted only by source-string tests, never rendered.

## Evidence inspected

**Commands run in the repo root (read-only; no app, test, doctrine or manifest file touched):**
- `./node_modules/.bin/tsc --noEmit` → exit 0, no diagnostics.
- `./node_modules/.bin/tsx --test` on `jungenZersetzung119.test.ts jungenZersetzung120.test.ts zersetzungResolver.test.ts worldStageDirector.test.ts jungenUi.test.ts jungenEngine.test.ts jungenCareer.test.ts jungeFairGame.test.ts jungenProof118.test.ts` → 9 files, 9 pass, 0 fail (cases: 12, 5, 17, 27, 12, 11, 10, 14, 7).
- `./node_modules/.bin/tsx --test src/game/*.test.ts` → `tests 294`, `pass 294`, `fail 0`, exit 0 (log `/tmp/wave120-fulltest.log`).
- `node --test tests/e2e/fleet-manifest.test.mjs` → 3 pass, 0 fail (it was failing before `world-stage-proof.mjs` was registered).
- `node --check tests/e2e/jungen-shadow-proof.mjs` → ok, 860 lines, mtime 12:20:14 (seat-10's final edit; no rerun after it).
- Independent probe `/tmp/wave120-probe.ts` (outside the repo; imports the committed fixtures; assertions in F2–F5 below).

**Read:** `src/game/zersetzungResolver.ts:404-720`; `src/game/jungenZersetzung120.test.ts:245-435`; `src/game/jungenZersetzung119.test.ts:400-410`;
`src/game/worldStageDirector.ts:170-260`; `src/game/worldStageDirector.test.ts:148-194`; `src/App.tsx:4010-4039,4056-4075,4590-4598`;
`src/components/ImperiumWorld3DView.tsx:9855-9937,10290-10310,10793-10799`; `src/game/jungenUi.test.ts:470-503`;
`src/components/PolityView.tsx:5176`; `src/components/JungenOperationsPanel.tsx:236-241`; `src/game/jungenEngine.ts:530-538`;
`tests/e2e/jungen-shadow-proof.mjs:586-784,795-860`; `tests/e2e/fleet-manifest.json:1-12,422`; `tests/e2e/README.md:7-8,51,72`;
`docs/gamedev-team/wave-120/08-programmer.md:9-14`; `docs/gamedev-team/wave-120/14-zersetzung-officer.md:49-56`;
`docs/gamedev-team/wave-120/10-harness.md:1-115`; seat-10's messages of 12:13 and 12:21; logs `/tmp/jungen-shadow-proof-120.log`, `-120b.log`,
`-120c.log`, `-120d.log`, `-120f.log`.

## Findings

**F1 — [Confirmed; the one blocking gap] No browser run is green yet, and the Acta phase was never observed.** `docs/gamedev-team/wave-120/10-harness.md`
now exists (12:20, 115 lines) and says so itself: the fleet manifest and the ledger assertions pass, the browser run is PARTIAL, and the chips
and Acta whisper are Unverified (`10-harness.md:9-16,77-80,105-109`). Run 1 failed at `initial-state` with an empty technique picker
(`tests/e2e/jungen-shadow-proof.mjs:395`): `AppDriver` rebuilds `dist/` only under `CIVIC_E2E_BUILD=1` (`10-harness.md:44-48`; the 11:39 `dist/`
predated Wave 120). Runs 120b and 120d (`CIVIC_E2E_BUILD=1`) got through the palette, the strike ledger and the Quick Resume reload
(`character_assassination` on `Gladiator-XI`: psyche 82, humiliation 30, darkness 10, heat 8, gang +3, −90 DA; `reloaded operation method zersetzung`)
and then died `CDP WebSocket closed unexpectedly (code=1006)` at `clickNavTab(3D Imperium)` (`/tmp/jungen-shadow-proof-120b.log`,
`-120d.log`; `tests/e2e/cdp-client.mjs:312`). `SWIFTSHADER` run 120c died at `seed` (`-120c.log`). The fresh-browser hand-off, after retargeting
the saved theater from `polity` to `world3d` (`tests/e2e/jungen-shadow-proof.mjs:795-830`), mounted `world3d-view` in run 120f but timed out on
the Acta board (`-120f.log`, failure at `tests/e2e/jungen-shadow-proof.mjs:830`, `EXIT=1`). Root cause: the board renders only when
`selectedEntity.id === 'entity_acta_diurna'` (`src/components/ImperiumWorld3DView.tsx:10294`, testid at `:10306`) and only the roster row
selects it (`:10796-10797`); the Wave 116 order waited for the board before clicking the row. The order is now fixed
(`tests/e2e/jungen-shadow-proof.mjs:834-837` — roster wait, row click, dossier check, board wait) but not re-run. A rerun is the remaining gate.

**F2 — [Confirmed fixed] F9: the resolver refuses an enrolled non-graduate by itself.** `resolveZersetzung` now calls `isGraduatedJunge` after the
enrolment guard and before the technique lookup (`src/game/zersetzungResolver.ts:428-433`); the wording is the same as `jungeStrike`'s
(`has not yet earned the Junge · Elite rank — the direct strike is a graduate's work.`). The committed case
`src/game/jungenZersetzung120.test.ts:247-284` proves refusal by reference, no outcome, the rank message winning over an unknown technique.
Probe: direct call from an enrolled non-graduate → `ok:false`, `sameRef:true`, no outcome, `dinarii` untouched.

**F3 — [Confirmed fixed] F8: the gang share is read after the strike's own darkness award and before the auto-rite.**
`addJungenDarkness(next, heirId, ZERSETZUNG_DARKNESS_REWARD)` at `src/game/zersetzungResolver.ts:503`; the share is computed from
`afterStrikeDark - beforeDark` at `:508-509`, i.e. before `performJungenRite` at `:515-524`. `gangShare` is then applied at `:657-662`; the striker's
`darknessDelta` at `:620` stays the full change including a newly sealed rite. Tests: legacy graduate + gang → `riteSealed:true`, striker +28,
`gangDarkness:3` not 7, brother +3, `beliefErosion:10` (×1.25), `gangTurns:2`, −45 DA (`src/game/jungenZersetzung120.test.ts:286-314`); sealed Elite
+ gang → rite unchanged, 10 → 3, striker +10 (`:315-337`). Probe reproduced both: 28/3 and 10/3, `dinariiDelta −45` each.

**F4 — [Confirmed, low] The `Math.max(1, …)` floor still pays the brother 1 when the strike awarded 0 at the 100 cap.**
`gangShare = Math.max(1, Math.round((afterStrikeDark - beforeDark) * ZERSETZUNG_GANG_DARKNESS_SHARE))` at `src/game/zersetzungResolver.ts:509`.
Probe on a legacy graduate with a gang brother: striker darkness 80 → delta 20 / gang 3; 90 → 10 / 3; 95 → 5 / 1; 98 → 2 / 1; 99 → 1 / 1;
**100 → 0 / 1** (the striker gains nothing, the brother still gains 1). With both at 100 the brother gains 0. No committed case pins the cap or
the floor — the whole new file is the five cases cited above (`src/game/jungenZersetzung120.test.ts:247-435`). Seat-14 discloses the floor at
`docs/gamedev-team/wave-120/14-zersetzung-officer.md:53`; the brief's 'quarter of the darkness the strike awarded (clamped by the 100 cap)'
would give 0. Needs a ruling and a test, not a blocker.

**F5 — [Confirmed, low] A stale formula survives in the Wave-119 test.** `src/game/jungenZersetzung119.test.ts:408` still asserts
`z.gangDarkness === Math.max(1, Math.round(z.darknessDelta * ZERSETZUNG_GANG_DARKNESS_SHARE))` ('the brother takes a quarter share (3)');
`:409` then asserts the literal 3. It passes only because that case's fixture seals all four rites (`:371-376`), so `darknessDelta` is 10 and both
formulas give 3; for an unsealed legacy graduate the expression would demand 7. The assertion should be rewritten to the literal/ledger form.

**F6 — [Confirmed, low] The duel labels are source-proof only, also appear on a miss, and the hooks are duplicated.** The only test is
`src/game/jungenUi.test.ts:473-502`, which reads `src/App.tsx` and `src/components/ImperiumWorld3DView.tsx` as strings (it does prove the chips
are conditioned on their own field and that one stage call carries `techniqueName`). No DOM or browser assertion reads `world-stage-technique` /
`world-stage-gang`; the registered `tests/e2e/world-stage-proof.mjs` does not mention them, and seat-10 confirmed the same. The resolver builds
its outcome on a miss too (`src/game/zersetzungResolver.ts:688-718`, `ok:true` is the call's return, not the strike), so `outcome.method === 'zersetzung'`
still selects the duel and `src/App.tsx:4020-4033` passes both names on a slipped roll as well as a landing. `data-stage-technique` and
`data-stage-gang` sit on both the overlay root (`src/components/ImperiumWorld3DView.tsx:9866-9867`) and the inner chips (`:9913`, `:9922`), so
`[data-stage-technique]` matches two nodes; use `data-testid` in any proof. Minor, not contradicted by the brief. Related: the panel lives in
`PolityView` (`src/components/PolityView.tsx:5176`), so the rite handler sets `worldStageRequest` while the player is there (`src/App.tsx:4063-4072`);
it is cleared only when the 3D view handles it (`src/App.tsx:4597-4598`). A rite performed in Polity therefore stages on the next 3D entry (as
seat-10's wiring note says); intended deferral or a surprise, but it is the same one-shot nonce mechanism the strike duel uses.

**F7 — [Confirmed, informational] The harness re-derivation reads correctly against the resolver and was not executed by me.** It now carries the
eleven-technique table and the `simple_sabotage` default (`tests/e2e/jungen-shadow-proof.mjs:51-66`); seeds a gang brother into the Elite's gang
(`:335-338`); asserts the palette and gang picker (`:395-402`); predicts the seeded coin with the resolver's seed
`cycle|elite|target|zersetzung|technique|attemptsBefore` (`:608`, matching `src/game/zersetzungResolver.ts:479`); loops until an operation with
`success:true` is read back from the save (`:616-640`); then asserts the ledger — `method:'zersetzung'` survives normalisation (`:647`),
`darknessDelta 10` / `heatDelta 8` (`:651-652`), strike-only gang +3 via `round(10 × 0.25)` (`:657`), one purse debit (`:658`), rites unchanged
and the Junge ledger untouched (`:660-661`), the ZersetzungRecord (`:676-681`) and the witness line (`:686`); then the save/reload round-trip
(`:755-770`) and the Acta Diurna crossing (`:793`). `tests/e2e/fleet-manifest.json:422` lists `world-stage-proof.mjs`; manifest totals are 78 files
and 62 focused (`tests/e2e/fleet-manifest.json:6,11`, matching `tests/e2e/README.md:7-8`).

**F8 — [Confirmed, low] A named-target Zersetzung rite still seals `beliefErosion: 0`.** The picker proof is only `{ targetId, targetName }`
(`src/components/JungenOperationsPanel.tsx:239`), and the engine writes `Math.max(0, proof.beliefErosion ?? 0)` (`src/game/jungenEngine.ts:535`);
the harness asserts this 0 explicitly (`tests/e2e/jungen-shadow-proof.mjs:559`), and seat-10 records it as H-03 (`10-harness.md:59-62`). It predates
Wave 120 and does not weaken the duel's own erosion (the strike ledger reports 10), but a rite that names a real target earns no belief erosion;
either supply `proof.beliefErosion` from the picker or accept and document 0. Not a blocker for this wave.

## Wave-2 task

### W2-RT-120-01 — Re-run the reordered Acta hand-off to JUNGEN_SHADOW_PROOF_OK, then prove the duel chips in the rendered stage and pin the 100-darkness floor

Seat-10 first: rerun `tests/e2e/jungen-shadow-proof.mjs` with `CIVIC_E2E_BUILD=1` after the `:834-837` reorder (roster row → dossier → board) and the
fresh-browser hand-off to a green `JUNGEN_SHADOW_PROOF_OK` that logs the Acta whisper, then update `docs/gamedev-team/wave-120/10-harness.md` with
the exact result line and log path. Then extend `tests/e2e/world-stage-proof.mjs` (or the shadow proof) so a landed Elite Zersetzung actually selects
a technique and a gang brother, waits for the `world-stage` overlay and asserts visible text plus `data-testid="world-stage-technique"` /
`data-testid="world-stage-gang"` (not `[data-stage-technique]`, which matches two nodes at `src/components/ImperiumWorld3DView.tsx:9866` and
`:9913`). Add the missing unit case for the 100-darkness cap and the `Math.max(1, …)` floor at `src/game/zersetzungResolver.ts:508-509`
(striker 100 → brother +0, or document the +1 as intended), rewrite the stale expression at `src/game/jungenZersetzung119.test.ts:408` to the
ledger-based assertion, and rule on F8 (`beliefErosion: 0` for a named-target rite).

## Confidence

- **High** on F2/F3 (engine): the committed cases state the exact outcomes, my independent probe reproduced 28/3 and 10/3 and the F9 refusal by
  reference, and the full 294-case suite is green.
- **High** on the stage wiring line anchors (F6): App handler, director fields and view hooks were read; tests pass; the source-string test is real
  evidence of structure only. **Unverified**: the chips in a rendered DOM, and any browser run of the harness.
- **High** on F5 (stale assertion); **medium** on F4 because no test or brief line settles whether the +1 at the cap is intended — seat-14's report
  discloses it, so a ruling is needed.
- **Not verified by me:** a green run of seat-10's harness (`10-harness.md` at 12:20 agrees: no run printed `JUNGEN_SHADOW_PROOF_OK`), the Acta Diurna whisper, or the stage chips in a rendered DOM.

Only file written is this report. No app/tests/git changes.
