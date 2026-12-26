# Wave 119 — Red-team & testing: independent verification of the live Zersetzung path

**Seat 01 · Red-team & testing · read-only verifier.** Timeline `tree-b6b9627493c75daf`, task `w119-verify`.

## Verdict

**PASS (conditional) for both lanes: the eleven-technique Zersetzung duel is the live Junge path, it debits exactly once at the chosen technique's
cost, and the palette carries the chosen technique and gang brother into it. No player-facing defect found.**

The two PASS claims (`docs/gamedev-team/wave-119/14-zersetzung-officer.md:9-10`, `docs/gamedev-team/wave-119/08-programmer.md:10-11`) are supported by
the code, by 293/293 green unit cases and by my own adversarial probe. Three conditions keep this short of a clean bill: the parity manifest still
fails (`node scripts/test-parity.mjs` — 1 unregistered test file and 4 test-file mismatches, lead-owned per
`docs/gamedev-team/wave-119/00-brief.md:49`), the real click path is **Unverified** in a browser (SSR and source-regex tests only), and the probe
surfaced two low-severity edges (F8 gang share includes the auto-rite rise; F9 the resolver has no rank guard of its own).

## Evidence inspected

**Commands (run in the repo root; no app, test or manifest file touched):**
- `./node_modules/.bin/tsc --noEmit` → exit 0, no diagnostics.
- `./node_modules/.bin/tsx --test src/game/jungenZersetzung119.test.ts src/game/jungenUi.test.ts src/game/jungeFairGame.test.ts src/game/jungenCareer.test.ts src/game/jungenProof118.test.ts src/game/zersetzungResolver.test.ts src/game/jungenEngine.test.ts src/game/jungenBoardUi.test.ts src/game/jungenPalette.test.ts src/game/jungenStage.test.ts`
  → `tests 10`, `pass 10`, `fail 0`; 116 CASES in those ten files (Zersetzung 12, UI 11, fair-game 14, career 10, proof 7, resolver 17, engine 11,
  board UI 17, palette 13, stage 4).
- `./node_modules/.bin/tsx --test src/game/*.test.ts` (what `npm test` runs, `package.json:17`) → `tests 293`, `pass 293`, `fail 0`, exit 0, 108.8 s.
- `node scripts/test-parity.mjs` → `PARITY FAILED`:
  `files=292 raw=30629/30570 lexical=30629/30570 nameChecks=3134 caseRows=3136 boundRows=3132 runners=292 missingFiles=0 extraFiles=1 problems=4`.
  Exact findings in F10; none is a unit-test failure.
- Independent probe `/tmp/verify119.ts` (outside the repo; self-contained fixtures built on `createInitialCampaign`, `enrollInJungen`,
  `performJungenRite`, four sealed rites + four drills for the Elite, a legacy graduate with an empty rite ledger): exit 0, assertions A1–G2 below.

**Read (not edited):** the `jungeStrike` signature, guards, zersetzung branch and torture tail (`src/game/jungeTargetOps.ts:431-599`); the whole
resolver entry path, cap, seed, ghost/Asylum branch, ledger and gang share (`src/game/zersetzungResolver.ts:268-705`); the handler and prop chain
(`src/App.tsx:3982-4029`, `src/components/SchoolStrikePanel.tsx:34-76`, `:186-320`, `:351-434`, `src/components/JungenOperationsPanel.tsx:716`,
`src/components/PolityView.tsx:5181`); both seat reports and the brief; the new and re-derived tests (`src/game/jungenZersetzung119.test.ts:201-632`,
`src/game/jungenUi.test.ts:391-471`).

## Findings

**F1 — [Confirmed] The guards run before the resolver, and a refusal costs nothing.** `jungeStrike` checks the heir, enrolment and `isGraduatedJunge`
at `src/game/jungeTargetOps.ts:439-450` and only then branches at `:451`. Probe E1: an enrolled, non-graduate Junge calling
`jungeStrike(..., 'zersetzung')` got `ok:false`, message `/Elite/`, state returned by reference; probe B1: an unknown technique (`arson`) returned
`ok:false`, same state reference, `/Unknown Zersetzung technique/` from `src/game/zersetzungResolver.ts:426`; a 60 DA purse refused `hiring_actors`
(95 DA) with state untouched (`src/game/zersetzungResolver.ts:464-468`). Covered by `src/game/jungenZersetzung119.test.ts:504-526` and `:571-590`
(both pass). Unknown *method* on a non-graduate is stopped by the rank guard first (probe E2).

**F2 — [Confirmed] One debit, the default is honest, and `outcome.zersetzung` is the resolver outcome.** The branch at
`src/game/jungeTargetOps.ts:451` calls `resolveZersetzung(campaign, heirId, targetId, techniqueId, { gangBrotherId })` at `:455` and returns at
`:456-475` — before the old table lookup at `:478`, so no 60 DA cost, table chance, deed, auto-rite or `applyStrikeSuccess` can run a second time.
`outcome.zersetzung` is set at `:473` (type `:172`). Probe A1, 4-arg call on an Elite: `dinarii` fell by exactly 45; exactly one deed and one
operation were added; `rz.roll === hashUnit('7|heir_j|<citizen>|zersetzung|simple_sabotage|0')`; and `rz` was `deepEqual` to the outcome of a direct
`resolveZersetzung(campaign, …, 'simple_sabotage', { gangBrotherId: null })` call on the same state. `src/game/jungenZersetzung119.test.ts:201-258`
asserts the same prices (45 DA, 8 psyche, 6 humiliation, trust −1, darkness +10, heat +8).

**F3 — [Confirmed] Named technique pricing and the seeded roll.** Probe B1: `time_is_a_circle` on an Elite cost exactly 85 DA and
`outcome.zersetzung.cost === 85` (report `:259-296` rows pass too). The seed is
`${cycle}|${heirId}|${targetId}|zersetzung|${techniqueId}|${attemptsBefore}` at `src/game/zersetzungResolver.ts:470` and the roll is `hashUnit(seed)`
clamped at `:471-473`; probe A1 compared it to the literal seed string and to the direct resolver roll. The 4-argument default is `simple_sabotage` in
the signature (`src/game/jungeTargetOps.ts:436`) and in App (`src/App.tsx:4003`).

**F4 — [Confirmed by probe] The 2-per-target cycle cap is school-wide and resets next cycle.** The count at `src/game/zersetzungResolver.ts:304-327`
scans every heir's strike operations, and the refusal is at `:443-448`. The seat's test (`src/game/jungenZersetzung119.test.ts:332-369`) only
exercises one heir, so probe C1 drove the cross-heir case: Elite `heir_j` attempt → `attemptsBefore 0`; legacy-graduate `heir_k` on the same citizen →
`attemptsBefore 1` (and `zersetzungAttemptsThisCycle` = 2); `heir_j` third → `ok:false`, `/2 times this cycle/`, state by reference, `dinarii` = 500 −
45 − 45 only; at `cycle + 1` the same target → `attemptsBefore 0` again; a different citizen → attempt 0. The cap is per target (`:304-320` keys
`op.targetId`), not per heir or per technique.

**F5 — [Confirmed] Mind-only targets refuse by reference; ghost and Asylum are distinct branches.** `findZersetzungTarget` admits only a citizen (not
the consort's agent) or another heir (`src/game/zersetzungResolver.ts:268-281`), refusal at `:427-433`. Probe F1/G1: pet, beast,
`family_psychiatrist`, `prisoner_rite` and the spouse target each gave `ok:false`, the same state reference and the `/works on the mind/` message; the
passing case at `src/game/jungenZersetzung119.test.ts:527-559` covers pet, beast, spouse, psychiatrist, prisoner and slave. Ghost =
`psyche <= 0 && humiliation >= 100` (`src/game/zersetzungResolver.ts:334-338`), sets the walking-ghost disorder and stays on the roster (`:520-534`,
`:557-563`); `psyche 0` below humiliation 100 lands at the Asylum and removes the victim (`:535-540`, `:564-572`). Both branch cases pass at
`src/game/jungenZersetzung119.test.ts:421-503` (I read the branches; I did not re-drive them in the probe).

**F6 — [Confirmed in source/SSR; browser Unverified] Eleven real rows reach `jungeStrike` only for Zersetzung.** `ZERSETZUNG_ROUND_TECHNIQUES`
(`src/game/zersetzungResolver.ts:156-158`, `ZERSETZUNG_ROUND_TABLE` `:153`) enumerated 11 distinct rows in my probe: `character_assassination` 90 DA,
`social_isolation` 70, `rumor_seeding` 60, `relationship_sabotage` 80, `intimidation` 50, `discrediting` 75, `dead_bird` 55, `pebble_counters` 65,
`time_is_a_circle` 85, `hiring_actors` 95, `simple_sabotage` 45. `SchoolStrikePanel` builds its options from that table
(`src/components/SchoolStrikePanel.tsx:39-59`), renders the technique select at `:285-297` (`data-testid` `jungen-zersetzung-technique-<id>`) and the
gang select only when the heir has gang brothers at `:299-316`; the click composes `schoolStrikeOptions(...)` and passes it at `:264-269`.
`schoolStrikeOptions` returns an options object only for `school === 'jungen' && method === 'zersetzung'` (`:65-76`), the Mädchen branch passes no
options, and App calls `jungeStrike` with technique + gang only for `'zersetzung'` (`src/App.tsx:3996-4006`) and the four-argument form for torture
(`:4006`). Grep finds only that one production Zersetzung call (`src/App.tsx:3998`) and no technique-less production `jungeStrike(... 'zersetzung')`;
the other call is torture. Tests are SSR plus source regex (`src/game/jungenUi.test.ts:391-441`, `:443-471`) — no real click (F11).

**F7 — [Confirmed] Torture is untouched and the flat trauma constant is gone.** Everything after `:478` is the old torture path
(`src/game/jungeTargetOps.ts:478-599`); the unreachable `spec.id === 'zersetzung'` terms at `:525-530` and `:565` sit behind that branch and no longer
affect Zersetzung. Grep of `src/` for `ZERSETZUNG_TRAUMA`: 0 hits; the only "flat 40" strings left are the new negative assertions
(`src/game/jungenZersetzung119.test.ts:228`, `src/game/jungeFairGame.test.ts:375`). The torture case at `src/game/jungenZersetzung119.test.ts:616-632`
passes (old seed, old price, no `outcome.zersetzung`, victim removed).

**F8 — [Low] The gang brother's darkness share also takes 25% of the auto-sealed rite's rise.** `darknessDelta` is computed after `performJungenRite`
auto-seals (`src/game/zersetzungResolver.ts:499-508`, computed `:604`) and the share is `Math.max(1, Math.round(darknessDelta * 0.25))` at `:643`.
Probe D1, a legacy graduate with an empty rite ledger and a gang brother: `riteSealed=true`, strike darknessDelta = 28 (10 + the rite's 18),
`gangDarkness=7`, striker 20 → 48, brother 0 → 7. Probe D2 (all rites sealed, the normal new-Elite case): darknessDelta 10 → gangDarkness 3, which is
what `src/game/jungenZersetzung119.test.ts:370-420` pins. So the share is only inflated for legacy graduates (or any future unsealed-rite striker)
whose Zersetzung auto-seals. Not a contract breach; the seats do not test this combination. Also probe G2 confirms the Wave-118 bridge still works
through the resolver: a legacy graduate's landed Zersetzung returned `riteSealed=true`, darknessDelta 28.

**F9 — [Low, latent] `resolveZersetzung` has no rank guard of its own.** Its only guards are the heir and enrolment checks
(`src/game/zersetzungResolver.ts:420-424`); the graduation gate sits only in `jungeStrike` (`src/game/jungeTargetOps.ts:444-450`). Probe E1: calling
`resolveZersetzung` directly with an enrolled, non-graduate Junge returned `ok:true` and landed `simple_sabotage` ("Octavius Vex lands Simple Sabotage
upon Aurelia-VII"). Today the only production caller is the gated `jungeStrike` (`src/game/jungeTargetOps.ts:455`; grep), so a player cannot reach it;
but the resolver is exported and documented as the engine entry (`src/game/zersetzungResolver.ts:413`). If a future caller reuses it directly the
Elite gate is lost. Cheap defence: repeat `isGraduatedJunge` in the resolver, or mark it internal-only.

**F10 — [Process, lead-owned] The parity manifest has not been refreshed for the renamed test cases.** `node scripts/test-parity.mjs` prints
`PARITY FAILED` with an unregistered file (`src/game/jungenZersetzung119.test.ts`) plus four mismatches: `src/game/jungeFairGame.test.ts` (raw/lexical
assertions 115 vs baseline 99; renamed rows, e.g. expected "jungeStrike: zersetzung lands — propagandaBelief moves and the citizen's affinity falls"
vs live "… — psyche, humiliation and belief move; no flat 40 remains", and "… lands on a pet — loyalty falls, the pet survives" missing);
`src/game/jungenCareer.test.ts` (65 vs 61; "a landed zersetzung leaves trauma and the consort grieves +6" → live "… takes 8 psyche and 6 humiliation,
and the consort grieves +6"; "the darkness die may be rolled again…" missing); `src/game/jungenProof118.test.ts` (163 vs 159; "Wave 118 — the cells
join the fair-game pool; prisoners and slaves take real harm" → live "… the torture pool while Zersetzung stays mind-only");
`src/game/jungenUi.test.ts` (132 vs 97, CASES 11 vs 9; "the next rite asks for live proof…" → live "the Zersetzung select lists all eleven
techniques…"). These are manifest-name and baseline-count findings, not failing tests — the suite is 293/293 green. Ownership:
`docs/gamedev-team/wave-119/00-brief.md:32`, `:49` puts the manifest refresh on the lead.

**F11 — [Unverified] No browser witness.** The panel was rendered by SSR string assertions and the click path by source regex
(`src/game/jungenUi.test.ts:391-471`); no AppDriver E2E opened the app, changed the select, clicked Zersetzung, or observed the toast and the stage
open (`src/App.tsx:4011-4025` only proves the source wiring). The `onJungeStrike` prop chain was read (`src/App.tsx:3982`,
`src/components/PolityView.tsx:5181`, `src/components/JungenOperationsPanel.tsx:716`) and the types check, but a real click (and whether the chosen
technique's line/select state survives the panel re-render) is Unverified. I also did not start a server or drive a browser in this seat.

## Wave-2 task

### W2-RT-119-01 — Refresh the parity manifest and prove the eleven-technique Zersetzung palette by a real AppDriver click from select to debit

Refresh `scripts/test-parity-manifest.json` so `src/game/jungenZersetzung119.test.ts` is registered and the renamed CASES and assertion counts in
`src/game/jungeFairGame.test.ts`, `src/game/jungenCareer.test.ts`, `src/game/jungenProof118.test.ts` and `src/game/jungenUi.test.ts` bind, then make
`node scripts/test-parity.mjs` pass. Add one AppDriver E2E that opens the Zersetzung palette for an Elite heir, chooses a named technique and
optionally a gang brother in `SchoolStrikePanel`, clicks Zersetzung and asserts the chosen-cost single debit, the resolver roll, the success/slip
toast, and the cross-heir 2-per-cycle cap. In the same change close F9 by guarding `resolveZersetzung` with `isGraduatedJunge` (or documenting it as
internal-only) and add a unit case for F8's legacy-graduate gang share.

## Confidence

**High** for the engine contract and wiring facts: typecheck clean, 293/293 unit cases, 10/10 focused files, and the independent probe A1–G2
reproduced the default pricing, single debit, deep-equal resolver outcome, literal-seed roll, cross-heir cap, refusals, torture fallback and
legacy-graduate auto-seal. **Medium-high** for the UI, which is verified only by SSR/source-regex tests plus my source read of `SchoolStrikePanel` →
`JungenOperationsPanel` → `PolityView` → `App`. **Unverified**: the real browser click, the stage jump after `outcome`, and the manifest rerun by the
lead. The parity failure is process-state, not a test failure; my probe lives in `/tmp`, outside the repo.

Only file written is this report. No app/tests/git changes.
