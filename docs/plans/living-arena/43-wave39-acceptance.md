# 43 · Wave 39 Acceptance Review — The Ludus Roll-Call + H1

Reviewer: designer (t17). Read-only on source/tests; this file is the only addition. Scope: the
**working-tree** arena diff on top of `668326c` (committed Wave 39 in `fd16a3a` plus uncommitted
refinements), judged against `docs/plans/living-arena/41-next-iteration-brief.md` §c and the
captain's H1 amendment (ridicule-bout victims `ally_bout_*` never enter careers/wounds/fallen).

## 1. Evidence run for this review

| Check | Where | Result |
| :--- | :--- | :--- |
| Refreshed snapshot **S2** = t16's `/tmp/t16-verify` S1 + the four arena files changed since S1 (`arenaGear.ts/.test.ts`, `arenaHonour.ts`, `arenaFoes.ts`) copied to `/tmp/t17-verify` | `tsc --noEmit` | **exit 0** |
| S2 targeted arena suites (arenaLedger/Fallen/Gear/Training/Honour/Foes/Wounds/Boon/GearShow/CleanSand/DocParity) | `/tmp/t17-verify` | **119 / 119 pass**, exit 0 |
| S2 full unit suite | `npm test` | **1797 / 1797 pass**, 0 fail, exit 0 |
| S2 production build | `npm run build` | **exit 0** (197 modules, built in 1.47 s) |
| Current main tree targeted arena + parity (`arena*.test.ts`, `arenaDocParity`, `docParityRegistry`) | workspace | **596 / 596 pass**, exit 0 |
| Current main tree full suite | `npm test` | **1876 / 1877** — sole fail `saveSystem.test.ts:402` (`cursusChampionship` undefined), Cursus team's in-flight default |
| Current main tree lint | `tsc --noEmit` | **exit 1** — only `raceEngine.test.ts` (3) + `cursusChampionship.test.ts` (1); **no Wave 39 file** |
| E2E (t16, S1; re-read, not duplicated) | `tests/e2e/wave39-la42-verify-gpu.json` / `wave39-la-final-gpu.json` | LA-42 **1/1 PASS** (4004 ms, `swiftshader=false`); full `LA-` **42/42 PASS**, 292.6 s |

Main-tree redness is concurrent Cursus Championship work (types/raceEngine/saveSystem), not the
arena slice; S2 proves the current arena slice is green in isolation. UI arena hunks in
`PolityView.tsx` / `App.tsx` are byte-identical to S1 (checked by diff; only line numbers moved in
`saveSystem.ts`); other teams' hunks (provocatio, Cursus, etc.) are present and untouched.

## 2. Checklist verdicts

| # | Acceptance item | Verdict | Evidence (current working tree) |
| :- | :--- | :--- | :--- |
| 1 | `arenaLedger` / `arenaLedgerEntry` API & rules (one entry per living `arenaTrainingOptions` fighter in order; title/boon zero when untitled; active wounds in save order; career null when never fought; fallen excluded; pure) | **PASS** | `src/game/arenaLedger.ts:33–50` (shape), `:56–90` (`arenaLedger`; fallen skip `:57,61`; title/boon `:66,83`; weapon `:84`; wounds `:85`; career `:67–72`), `:93–99` (`arenaLedgerEntry`); tests `arenaLedger.test.ts:64,77,138,156,179,217` |
| 2 | Fallen release: fresh fall prunes loadout (+ `beast:`/`hybrid:` twin), training marker, wound rows **after** the wall snapshot; no-op paths same reference; others untouched | **PASS** | `arenaFallen.ts:83–141` (`pruneFallenFighterState`; twin expansion `:94–97`; loadouts `:99–109`, training `:111–121`, wounds `:123–132`, same-ref `:134`), `:151–187` (`recordArenaFallen`; snapshot before prune `:166–186`); tests `arenaFallen.test.ts:234,301` (twin wound leak covered `:279–290`) |
| 3 | Roll-Call panel + `arena-rollcall-<fighterKey>` chip content + empty state | **PASS** | `PolityView.tsx:5317–5384`: heading `:5325`, chip `:5331`, byname/boon `:5338–5344` (`arena-rollcall-boon-<key>`), weapon/bare `:5349–5351`, wound names + cycles `:5352–5364`, `Lv · XP/next XP` `:5365–5367`, `W/B` `:5369`, trained marker `:5371–5373`, empty state `:5376–5380`; `arenaLedger.ts:70` treats `bouts: 0` as no career |
| 4 | Equip dropdown living-only; *Currently fitted* living-only with `Strip` (`arena-unequip-<fighterKey>`) wired to `unequipArenaWeapon` + autosave | **PASS** | `PolityView.tsx:5387–5407` (options from `arenaLedger`, remembered target validated `:5404–5407`), `:5454–5491` (`fitted = arenaLedger(...).filter(weapon)` `:5455`; `Strip` `:5473–5480`); `App.tsx:253,3031–3039` (handler stores `res.state`, autosaved); `arenaGear.ts:491–517` (`unequipArenaWeapon`, twin-aware `:496–510`, same-ref refusal `:504–506`); tests `arenaGear.test.ts:151,185,208` |
| 5 | *Wounds & the Medicus* living-only; no ghost wound, no `arena-treat-<ghost>-*`, no charge for a corpse | **PASS** | `PolityView.tsx:5493–5541` (`living = arenaLedger(campaign)` `:5494`; wounds only from living entries `:5504–5532`; empty test `:5533`); `arenaLedger.ts:85`; `arenaWounds.ts:318–344` unchanged engine; LA-42 asserts ghost absent (`living-arena.e2e.mjs` LA-42 `hasGhostTreat`, `woundText`) |
| 6 | Roll of Honour fallen marker / snapshot byname / no boon; living chips unchanged | **PASS** | `PolityView.tsx:5543–5610`: fallen set `:5545`, snapshot map `:5546–5548`, `fallen` `:5559`, snapshot-first byname `:5560–5565`, `†` `:5573`, `arena-career-fallen-<key>` `:5577–5582`, boon branch skipped when fallen `:5576,5583–5595`; living `arena-boon-<key>` kept `:5583–5594`; LA-42 asserts both |
| 7 | `normalizeArenaWeaponLoadouts` (plain object, known `<kind>:<id>` + known weapon id, 64 valid cap) wired in `saveSystem` | **PASS** | `arenaGear.ts:189–219` (kinds/limit `:189–190`, normalizer `:203–219`); `saveSystem.ts:1072`; tests `arenaGear.test.ts:229,262` |
| 8 | Validate-then-cap normalizers (training / careers / rivals / wounds / fallen) | **PASS** | `arenaTraining.ts:56–66`; `arenaHonour.ts:110–112` (+ `Array.isArray` reject `:111`); `arenaFoes.ts:121–123`; `arenaWounds.ts:126` (`ARENA_WOUND_LIMIT` `:38`); `arenaFallen.ts:36–38`; tests `arenaTraining.test.ts:240`, `arenaHonour.test.ts:322`, `arenaFoes.test.ts:341`, `arenaWounds.test.ts:246`, `arenaFallen.test.ts:331` |
| 9 | Capped training write: fresh marker survives its own normalizer; oldest cycle evicted (ties: insertion order); paid session cannot repeat | **PASS** | `arenaTraining.ts:194–204` (normalize `:194`, eviction `:195–202`, write `:203`); test `arenaTraining.test.ts:253` (tie assertion `:270`); plan wording matches (`42-wave39-ludus-roll-call.md:48,98`) — t16-F4 closed |
| 10 | Tamed-pet check on the roster (legacy corrupt saves only) | **PASS** | `arenaTraining.ts:78–82` (`pet.tamed === true` `:80`); default hound is tamed (`lifeSimEngine.ts:1364–1371`); active pet only ever set from tamed beasts (`lifeSimEngine.ts:1701–1735`); test `arenaTraining.test.ts:287`; docs `arena-breeding-gambling.md:472` |
| 11 | H1: `ally_bout_*` / `ally:bout_*` ridicule victims excluded from careers, wounds, wall; real house fighter on the same card still recorded | **PASS** | `combatEngine.ts:3230–3234` (roster guard `:3231`, victim guard `:3234`); `arenaHonour.ts:153–154`; `arenaWounds.ts:247–248`; `arenaFallen.ts:162–163`; tests `arenaFallen.test.ts:343,393` (real beast still carved `:422`); full-outcome assertion `:418–422` |
| 12 | Parity row `arena-ludus-roll-call` + updated `includes` (fallen wall, gear worn-seen, wounds, roll of honour); docs & plan 42 | **PASS** | `docParityRegistry.ts:2537–2554` (row after Clean Sand, following `arena-fallen-wall`; includes heading, `arenaLedger(campaign)`, `arenaLedgerEntry`, `arena-roll-call`, `arena-rollcall-<fighterKey>`, `arena-rollcall-boon-<fighterKey>`, `arena-unequip-<fighterKey>`, `normalizeArenaWeaponLoadouts`, release sentence, H1 sentence, empty state); updated rows at `arena-fallen-wall`/`arena-gear-worn-seen`/`arena-wounds-sand-remembers`/`arena-roll-of-honour`; `docs/arena-breeding-gambling.md:460–472`; `docs/gameplay-complete-guide.md:453`; `docs/feature-overview-good-and-evil.md:143`; `DOCUMENTATION.md:52,174`; `docs/plans/living-arena/42-wave39-ludus-roll-call.md`; registry + parity suites pass on main tree |
| 13 | LA-42 armory-only on GPU without `--swiftshader`; quiet-host full `LA-` regression | **PASS** (t16 evidence, re-read) | `tests/e2e/living-arena.e2e.mjs:12997+` (LA-42: seeds living beast + ghost `slave:gone_daga`, asserts Roll-Call content, ghost absence, fallen mark/no boon, Strip autosave persistence, ghost key untouched, no `hybrid:` key left); `tests/e2e/wave39-la42-verify-gpu.json` 1/1 PASS 4004 ms; `tests/e2e/wave39-la-final-gpu.json` 42/42 PASS `swiftshader=false` 292.6 s |
| 14 | No new save field; `types.ts` carries no arena hunk | **PASS** | `git diff HEAD -- src/game/types.ts` has 0 arena lines; ledger is pure over existing optional fields (`arenaLedger.ts:11–13`) |

## 3. Findings (none blocking)

- **A1 — out of scope, release gate (inherited t16-F1).** The shared main tree is red from
  concurrent Cursus Championship edits: lint `raceEngine.test.ts:1221/1229/1235` +
  `cursusChampionship.test.ts:305`; full suite 1876/1877 with `saveSystem.test.ts:402`
  (`cursusChampionship` default missing). Wave 39 files are clean (S2 + targeted 596/596).
  *Required fix:* owning teams land their work; release manager re-runs lint/test/build on the
  merged tree before commit. Not a Wave 39 defect.
- **A2 — LOW (documented):** Roll of Honour falls back to the live-recomputed byname when the
  Wall snapshot `byname` is null (`PolityView.tsx:5560–5565`). Harmless in practice (career-derived
  titles match the snapshot; gear/wound-derived titles are already pruned), and recorded in plan 42
  §7. *Optional follow-up:* use the snapshot only (`snapshotByname`) and render no byname when it is
  null.
- **A3 — LOW (robustness note):** `arenaLedger` tests `rawCareer.bouts !== 0` without type guards
  (`arenaLedger.ts:69–72`), so a pre-normalization corrupt career object without `bouts` would be
  surfaced as `career` and render `undefinedW/undefinedB`. Save normalizer (`normalizeArenaCareers`)
  prevents this on every real save. *Optional follow-up:* require `Number.isFinite(rawCareer.bouts)
  && rawCareer.bouts > 0`.
- **Resolved since t16:** t16-F3 twin-only Strip message now reads `loadouts[present[0]]`
  (`arenaGear.ts:507–508`) and test `arenaGear.test.ts:211–218` asserts the weapon name is printed
  and `undefined` never is; t16-F4 plan/doc eviction wording now says “ties: insertion order”
  (`42-wave39-ludus-roll-call.md:48,98`; `docs/arena-breeding-gambling.md:472`). t18 closed.

## 4. Verdict

**ACCEPT.** Every Wave 39 acceptance item in the brief's checklist and the H1 amendment passes on
the current working-tree arena slice (refreshed snapshot S2: lint 0, 1797/1797, build 0; main-tree
arena + parity suites 596/596; t16 GPU LA-42 1/1 and full `LA-` 42/42). No repair task is needed
for Wave 39. The only release-blocking item is A1, owned by the concurrent Cursus Championship
teams; the release manager must re-run lint/test/build on the merged tree before commit. A2/A3 are
optional low-severity polish, and the Wave 39 arena code should not be re-edited for them.
