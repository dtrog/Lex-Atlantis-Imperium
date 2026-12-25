# Wave 115 — DeepSeek Harness: prove the shadow in E2E

*Seat 10 — DeepSeek Harness. Read-only consolidated review for Wave 115. **Snapshot:** HEAD `e02c749` · 2026-12-25 07:40:29 CET · 128 dirty/untracked working-tree entries · `docs/gamedev-team/wave-115/` held 0 reports when this seat read it. Every count below was re-measured this seat unless marked "from the report".*

## Verdict

**FAIL for the harness's claim to prove the Jungen blueprint in a browser; PASS for the static unit gate.**

Holds (re-measured this seat):

- `npm run --silent test:parity` → `files=278 raw=28070/28070 lexical=28070/28070 nameChecks=2900 caseRows=2900 boundRows=2900 runnableRows=2900 runners=278 missingFiles=0 extraFiles=0 problems=0` · `PARITY OK` (exit 0).
- The five Jungen suites all pass: `jungeFairGame.test.ts` 14 cases, `jungenEngine.test.ts` 11, `jungenMissionBoard.test.ts` 15, `jungenOperations.test.ts` 12, `jungenStage.test.ts` 4 — 56 logical cases under one `node:test` wrapper each (`./node_modules/.bin/tsx --test <five files>`, exit 0).
- The mission-board engine is a real, seeded contract: `src/game/jungenMissionBoard.ts:91` five methods, `:595` `generateJungenMissionBoard`, `:646` `ensureJungenMissionBoard`, `:684` `jungenMissionBoardLock`, `:708` `jungenMissionCanServe`, `:815` `outbidJungenMission`, `:881` `resolveJungenMission`; `src/game/jungeTargetOps.ts:84` two Jungen methods, `:185` `rollJungeDarkness` (6–12), `:222` `jungeTargetList`, `:341` `jungeStrike`.
- The Jungen UI is mounted: `src/components/PolityView.tsx:4906–4915` renders the Mädchen `SchoolStrikePanel` and `<JungenOperationsPanel>`, wired in `src/App.tsx:3887` (darkness roll) and `:3900` (strike).

Fails (measured here):

- **No browser E2E in the repo exercises the Jungen at all.** A grep for `Jungen|junge|Umbra` across `tests/e2e/*.mjs` and `tests/e2e/verb-smoke-manifest.mjs` returns zero matches. The 56 unit cases are engine calls (plus regex source-pins); no seeded Chamber save is ever opened in a browser, no HUD Advance Cycle is clicked with a Junge above 85, no shadow seizure or strike is confirmed against the live autosave, and the Junge Umbra stage is never waited on (H-01, H-04, H-05).
- **The mission board is unreachable and its persistence is silently dropped.** `normalizeJungenRecord` (`src/game/saveSystem.ts:1466`) rebuilds the record from a fixed field list (`:1556–1572`) that has no `missionBoard`; a real `tsx -e` probe returned `missionBoard in normalized: false`, `missionBoard kept: false` (heat 40 and one operation survived). Independently, a grep for `missionBoard|resolveJungenMission|outbidJungenMission|generateJungenMissionBoard|jungenMissionQueue` over `src/` finds only the engine, its test and a type import — no component or App handler mounts or calls it (H-02).
- **The E2E fleet manifest has drift and no validator.** Disk has 75 `tests/e2e/*.mjs`, `tests/e2e/fleet-manifest.json` lists 71 and `tests/e2e/README.md:7` says 71: four tracked focused scripts are unregistered (H-03). Nothing reads the manifest except the README.
- **`wave:check` cannot see a browser gap.** `scripts/gamedev-wave.mjs` runs the parity census and a TAP unit run; it never touches `tests/e2e/fleet-manifest.json`, never launches Chrome, never asserts a `data-testid` exists in the rendered app (H-03, H-07).

Question → answer:

| Question | Answer | Finding |
| :--- | :--- | :--- |
| Does any E2E seed a Junge and click the Jungen panel? | No — zero Jungen matches in `tests/e2e/` | H-01 |
| Is darkness → 85 → Advance Cycle seizure proven in a browser? | No — engine unit tests only; `advance-cycle` seed has no Junge | H-04 |
| Can a player reach the mission board? | No UI mounts it; its record is dropped by save normalization | H-02 |
| Is the 3D Junge Umbra proven to load in a real page? | No — source-pin tests + a one-off manual walk from Wave 113 | H-05 |
| Does the parity gate cover this? | It counts static assertions in `src/game/*.test.ts` only | H-07 |
| Does the E2E fleet manifest match disk? | No — 71 listed, 75 on disk, 0 consumers | H-03 |
| Does the strike-palette copy match the Wave-115 split? | No — jungen copy still names four methods | H-06 |

Blueprint ↔ proof matrix (what a Wave-115 Jungen E2E would have to back):

| Blueprint promise | Engine unit proof today | Browser E2E today | Verdict |
| :--- | :--- | :--- | :---: |
| Son enrolled only with potential (`JUNGEN_POTENTIAL=16`) | `jungenEngine.test.ts` + `jungeFairGame.test.ts` | none | unit only |
| Four mind drills → `Junge · Elite` | `jungenEngine.test.ts` (step/graduate) | none — no click on `jungen-enrol-*` / drill UI | unit only |
| Darkness die +6–12, only after graduation | `jungeFairGame.test.ts` (`rollJungeDarkness`), `jungeTargetOps.ts:185` | none — die button `jungen-darkness-roll-*` never clicked | unit only |
| Darkness ≥85 → shadow seizure, −25–50, chronicle "The shadow took him" | `jungenEngine.test.ts` (`checkJungenShadowSeizure`), `jungenEngine.ts:347` | none — Advance Cycle never run with a Junge at the ledge | **gap** H-04 |
| Two-method strike (torture, Zersetzung), cost paid even on failure, target not removed | `jungeFairGame.test.ts` (`jungeStrike`) | none — `jungen-strike-*` buttons never clicked | **gap** H-01 |
| Psychiatrist: d6+3, max 4 sessions | `jungenEngine.test.ts` | none | unit only |
| Mission board: 2–4 offers, bid/outbid/resolve, favours/perks | `jungenMissionBoard.test.ts` (15 cases) | none and no UI mounts it; save drops it | **gap** H-02 |
| 3D Junge Umbra dais, GLB swap, label, pick | `jungenStage.test.ts` source-pins only | none — loaded flag `:6746` never awaited | **gap** H-05 |
| Save/reload round trip | `saveSystem.test.ts` covers operations only | none for Jungen | **gap** H-02 |

Harness pieces: today → what Wave 2 must add:

| Piece | Today (measured) | Needed extension |
| :--- | :--- | :--- |
| Parity gate (`scripts/test-parity.mjs`) | 278 files / 28070 asserts / 2900 cases, static census only | keep green; refresh only touched saveSystem rows; cannot replace behavioural proof |
| Wave gate (`scripts/gamedev-wave.mjs`) | parity + TAP unit run; no browser, no E2E manifest read | runner-up: optional focused-E2E hook; at minimum never cite `wave:check PASS` as browser proof |
| Fleet manifest (`tests/e2e/fleet-manifest.json`) | 71 entries vs 75 files on disk; 0 consumers | register new proof + 4 orphans; add disk-vs-manifest check |
| Verb smoke (`verb-smoke-manifest.mjs`) | 7 verbs, `advance-cycle` seeds no Junge | runner-up: a Jungen seizure verb so `npm run smoke:verbs` catches a dead cycle hook |
| Focused E2E pattern (`madchen-strike-cinematic.mjs`) | proven for Mädchen only | copy its Save-dialog seed → lineage click → `data-*` assert → autosave assert recipe for `jungen-shadow-proof.mjs` |

## Evidence inspected

**Snapshot and tree**

- `date` → 2026-12-25 07:40:29 CET; `git rev-parse --short HEAD` → `e02c749`; `git status --short | wc -l` → 128.
- `ls docs/gamedev-team/wave-115/` → empty at 07:40 (other seats not yet landed).
- `ls tests/e2e/*.mjs | wc -l` → 75. `fleet-manifest.json` → `counts {total:71,suites:7,harness:5,manifest:1,selftest:1,focused:57,registeredTests:248}`, 71 entries with keys `file,kind,group`; `madchen-strike-cinematic.mjs` is the last entry (`:392–394`).

**Commands re-run this seat**

| Command | Result |
| :--- | :--- |
| `npm run --silent test:parity` | exit 0 · `PARITY OK` · files=278 raw=28070/28070 lexical=28070/28070 nameChecks=2900 caseRows=2900 boundRows=2900 runnableRows=2900 runners=278 missingFiles=0 extraFiles=0 problems=0 |
| `tsx --test src/game/{jungeFairGame,jungenEngine,jungenMissionBoard,jungenOperations,jungenStage}.test.ts` | exit 0 · 5 files pass · 14+11+15+12+4 = 56 cases |
| `tsx -e` import `normalizeJungenRecord`, round-trip a record with `missionBoard {cycle:3, offers:[{id:'o1',title:'x'}], resolutions:[{missionId:'o1'}], perks:['blind_eye'], patronFavours:{p1:2}]`, `heat:40`, 1 operation | `missionBoard in normalized: false`; keys `enrolled,trainingCycles,graduated,darkness,psychiatristSessions,heat,operations,mindRites,gang,viceDoses`; `heat kept: 40`, `ops kept: 1`, `missionBoard kept: false` |
| node one-liner comparing `tests/e2e` disk to the manifest | disk 75, manifest 71; on disk not in manifest: `arena-cinematic-wait.mjs`, `arena-verdict-auto.mjs`, `immersive-cast-arena-t54.mjs`, `immersive-cast-face-pass-t85.mjs`; in manifest not on disk: none |
| grep `fleet-manifest` in `scripts tests src` | only `tests/e2e/README.md` |
| grep `Jungen\|junge\|Umbra` in `tests/e2e/*.mjs`, `tests/e2e/verb-smoke-manifest.mjs` | 0 matches |
| grep `missionBoard\|MissionBoard\|resolveJungenMission\|outbidJungenMission\|generateJungenMissionBoard\|jungenMissionQueue` in `src/` (excluding `jungenMissionBoard.*`, `types.ts`) | only `src/game/jungeFairGame.test.ts:6` and `src/game/jungeTargetOps.ts:31` (`heirJungenHeat`) — no component/App caller |

**Harness source read**

- `scripts/test-parity.mjs` (416 lines): `checkParity(root)` `:259`; per-file raw+lexical assertion census, consolidated marker (`:289`), CASES name binding and runnable-row check (`:274–313`), fail-closed `extraFiles`/`missingFiles` (`:369–370`), summary line `:373`; CLI `--json`, `--root` `:385–397`. It never executes tests.
- `scripts/gamedev-wave.mjs` (485 lines): parity spawn note `:14–19`, unit TAP run note `:22–23`, `tapIsGreen` `:174–181`; no reference to `tests/e2e` or `fleet-manifest`.
- `scripts/test-parity-manifest.json`: Jungen blocks — `jungeFairGame.test.ts` 96 asserts/14 caseNames, `jungenEngine.test.ts` 122/11, `jungenMissionBoard.test.ts` 171/15, `jungenOperations.test.ts` 94/12, `jungenStage.test.ts` 51/4; baseline `files=278`, `registeredCases=2900`, `assertCallsRaw=28070`.
- `tests/e2e/README.md` (137 lines): fleet counts `:7–11`; registered totals 248 `:11`; focused-proof how-to `:98–123`; "Do not edit this folder's scripts in a review wave" `:133–134`.
- `tests/e2e/fleet-manifest.json` (396 lines): counts `:5–13`; schema; one entry per file.
- `tests/e2e/verb-smoke-manifest.mjs` (749 lines): `VERBS` at `:166`; the `advance-cycle` entry at `:443–466` clicks `[data-testid="hud-advance-cycle-btn"]` and reads autosave `cycle`; its seed contains no Junge and no seizure expectation.
- `tests/e2e/madchen-strike-cinematic.mjs` (203 lines, Wave 108): the only strike E2E — seeds the Mädchen via the Save dialog (localStorage `lex_atlantis_imperium_slots_v2`), Load Autosave, Polity tab → `[data-testid="polity-subtab-lineage"]` → `madchen-executions-<heirId>` → `madchen-exec-<targetId>-<heirId>`, waits for `madchen-strike-cinematic` attributes, closes. It never touches the Jungen. This is the pattern a Jungen proof should copy.

**App/engine anchors read**

- `src/game/jungenEngine.ts`: `JUNGEN_SHADOW_SEIZURE_THRESHOLD = 85` `:40`; `stepJungenTraining` `:211`; `checkJungenShadowSeizure` `:347`; `JUNGEN_SHADOW_SEIZURE_DROP_MIN/MAX` `:55–56`.
- `src/game/strategyEngine.ts:4831–4833`: `const withJungen = checkJungenShadowSeizure(stepJungenTraining(withKeeper));` — the Advance Cycle wiring that no browser test exercises.
- `src/game/types.ts:567` `JungenOperationKind` includes `'mission'`; `:631` `missionBoard?: JungenMissionBoardRecord`; `:741` `interface JungenMissionBoardRecord`.
- `src/game/saveSystem.ts:1466` `export function normalizeJungenRecord(value: unknown): JungenRecord | undefined`; fixed return object `:1556–1572`; caller `:1129`.
- `src/components/SchoolStrikePanel.tsx`: `SCHOOL_METHODS` `:48–53` (jungen: torture, zersetzung only); engine bridges `:61–79`; buttons `:161–181`; jungen copy still says "Four methods answer" `:240`; panel testid `:232`; darkness die button `:191`.
- `src/components/JungenOperationsPanel.tsx` (303 lines): `data-testid="jungen-panel"`, `jungen-panel-notice`, `jungen-shadow-work`, `jungen-candidates`; JungenCard testids `jungen-heir-*`, `jungen-rank-*`, `jungen-training-*`, `jungen-darkness-*`, `jungen-darkness-bar-*`, `jungen-darkness-threshold-*`, `jungen-mind-rite-*-*`, `jungen-psychiatrist-*`, `jungen-treat-*` (disabled at 4), `jungen-graduated-*`, `jungen-enrol-*`; intro copy `:235` repeats four methods.
- `src/App.tsx:292` imports `jungeDarknessRollFn/jungeStrikeFn/madchenStrikeFn`; `:3887` `onRollJungeDarkness`; `:3900` `onJungeStrike`; no `onOutbidJungenMission`/`onResolveJungenMission` handler exists.
- `src/components/ImperiumWorld3DView.tsx`: `JUNGEN_UMBRA_MODEL_URL` `:519`; entity `entity_jungen_umbra` `:1189`; post/slot/loader `:6618–6745`; `container.setAttribute('data-jungen-umbra-loaded', '1')` `:6746` (success only).
- `src/game/jungenStage.test.ts` (consolidated; 51 asserts/4 cases): regex/source pins over the component text and measured GLB bytes (`:86–96` etc.) — not a browser test.

**Not run here:** any E2E / Chrome / CDP / browser session, `npm run smoke:verbs`, `npm test` (full), `npm run lint`, `npm run build`, Blender/GIMP, or any LLM call. Numbers for those are not claimed.

## Findings

| ID | Sev | Evidence | Impact | Fix |
| :--- | :---: | :--- | :--- | :--- |
| H-01 | P1 | grep `Jungen\|junge\|Umbra` across `tests/e2e/*.mjs` + `verb-smoke-manifest.mjs` → 0 matches; Jungen coverage exists only as 56 `src/game` unit cases (five suites, parity-bound) | The entire blueprint — enrolment UI, roll die, strike, seizure, 3D stage — is unproven in a real app render; an App/Polity wiring regression stays parity-green | **W2-HARNESS-115-01**: focused `tests/e2e/jungen-shadow-proof.mjs` |
| H-02 | P1 | `src/game/saveSystem.ts:1556–1572` return object lacks `missionBoard`; executed probe `missionBoard kept: false`; zero `src/` callers of the board functions outside the engine/test | Wave-113 board cannot be opened by a player; a Save→Load round trip silently erases the board, resolutions, perks, patron favours and sweeteners; no test catches it | Carry `missionBoard` in `normalizeJungenRecord` + round-trip unit case in this W2 task; UI wiring is a **runner-up** (nothing to click yet) |
| H-03 | P1/P2 | disk 75 `tests/e2e/*.mjs` vs manifest 71 (`counts.total:71`, README `:7`); unregistered: `arena-cinematic-wait.mjs`, `arena-verdict-auto.mjs`, `immersive-cast-arena-t54.mjs`, `immersive-cast-face-pass-t85.mjs`; `grep -rln fleet-manifest scripts tests src` → README only; `scripts/gamedev-wave.mjs` never reads it | Fleet registration is honour-only; an unregistered E2E is invisible to every tool; README counts already lie by four; `wave:check PASS` says nothing about any browser proof | Register the four + add a manifest-vs-disk check; new E2E registered in the same change |
| H-04 | P2 | `src/game/strategyEngine.ts:4831–4833` is the only cycle path; `checkJungenShadowSeizure` is unit-tested directly only; `advance-cycle` verb (`verb-smoke-manifest.mjs:443–466`) seeds no Junge; grep zero in `tests/e2e` | If `checkJungenShadowSeizure(stepJungenTraining(...))` were dropped from Advance Cycle, all 56 cases and parity would stay green; the player-facing "seizure at 85" would silently die | Seed a graduated Junge at darkness ≥85 in the W2 E2E, click HUD `hud-advance-cycle-btn`, assert op `kind:'seizure'`, chronicle "The shadow took him", darkness drop 25–50, one seizure per cycle |
| H-05 | P2 | `src/game/jungenStage.test.ts:86–96` asserts regex matches on `ImperiumWorld3DView.tsx` source + GLB file metrics; `data-jungen-umbra-loaded` is set at `ImperiumWorld3DView.tsx:6746`, pickable at `:6697`; no committed E2E waits for it; Wave-113 live walk was one-off | A 404 or loader failure, a missing label/pick target, or a console error at the Umbra post passes parity; the fallback-vs-loaded distinction is never observed in-page | In the W2 E2E, walk to the Mädchen yard (existing `openWorldTravel`/travel helper) and assert `[data-jungen-umbra-loaded="1"]`, `entity_jungen_umbra` roster/pick and no `driver.cdp.getErrors()` |
| H-06 | P3 | `SchoolStrikePanel.tsx:48–53,161–181` render only torture + Zersetzung for `jungen`, yet `:240` and `JungenOperationsPanel.tsx:235` still say "Four methods answer: assassinate, Zersetzung, torture, humiliate" | Copy contradicts the shipped Wave-115 capability split; an E2E asserting only the two `jungen-strike-*` testids would pass while the screen lies to the player | One-line copy fix in the W2 task (Jungen: torture + Zersetzung; Mädchen keeps its two) |
| H-07 | P3 | `scripts/test-parity.mjs:259–373` is a static assertion census over `src/game/*.test.ts`; `scripts/gamedev-wave.mjs:22–23,174–181` adds a TAP unit run only; neither executes a browser nor reads E2E manifests | `PARITY OK` / 28070 asserts certifies no rendered behaviour; "unit green" is easily mistaken for "playable proven" in the ledger | Named follow-up: a `wave:check --e2e <focused>` or fleet validator; not in this W2 task |

What holds and should be preserved:

- Parity is genuinely fail-closed on file existence and per-file assertion counts: any new `src/game/*.test.ts` not in the manifest, or any changed raw assert count, turns red (`summary missingFiles/extraFiles/problems`). The Wave-115 task owner must refresh only the touched manifest rows and baseline sums.
- The engine layer of the blueprint is well tested at the unit level: 56 cases cover enrolment gate, drills/graduation, darkness, psychiatrist, target listing, two-method strike, darkness die and the board's offer/bid/outbid/resolve contract.
- The Mädchen E2E (`madchen-strike-cinematic.mjs`) proves the full browser recipe works for the sister school: dialog-seeded autosave → real click path → `data-*` assertion → autosave assertion → close. The Jungen proof is mostly a faithful re-seed of that recipe.

## Wave-2 task

### W2-HARNESS-115-01 — Jungen shadow proof in E2E + mission-board save fidelity

- **Goal.** One focused, default-GPU browser E2E proves the Junge path the player can actually take today (roll → 85 → Advance Cycle seizure → strike → Save/Load), and the mission board survives a save round trip. The E2E is registered in the fleet manifest so the harness stops being blind to it.
- **Files (one owner, only these).**
  - `src/game/saveSystem.ts` — carry a validated `missionBoard` through `normalizeJungenRecord` (`:1466`, return `:1556–1572`), matching the `JungenMissionBoardRecord` shape (`types.ts:741`), dropping invalid boards rather than inventing data.
  - `src/game/saveSystem.test.ts` — add one CASE: a record with board/resolutions/perks/patronFavours/heat/operations survives `normalizeJungenRecord`; a malformed board is dropped. (Parity: bump this file's row and the two baseline sums only.)
  - `src/components/SchoolStrikePanel.tsx` — H-06 copy only: Jungen line names torture + Zersetzung.
  - new `tests/e2e/jungen-shadow-proof.mjs` — seed via the Save-dialog/localStorage autosave recipe of `madchen-strike-cinematic.mjs:41–120` (his heir id, e.g. `heir_e2e_galen`, male, `jungen {enrolled:true, trainingCycles:4, graduated:true, darkness:80}` plus a target heir/citizen), open Polity → `polity-subtab-lineage`, assert `[data-testid="jungen-panel"]`; click `[data-testid="jungen-darkness-roll-<id>"]` and assert autosave darkness rose by 6–12; ensure darkness ≥85, close the dialog, click `[data-testid="hud-advance-cycle-btn"]`, assert in the autosave one new operation `kind:'seizure'`, the chronicle line containing "The shadow took him", darkness fell by 25–50 and heat/ops updated; pick a named target with `[data-testid="jungen-strike-target-<id>"]`, click `[data-testid="jungen-strike-torture-<id>"]` (after ensuring the purse covers the table cost from `jungeTargetOps.ts:89`) and assert the `kind:'strike'` op, dinarii spent, darkness/heat delta and that the target is still present; assert `[data-testid="jungen-strike-assassinate-<id>"]` / `humiliate` are absent; Save → Load Autosave and assert the `missionBoard` object (offers/resolutions/perks/patronFavours) is preserved; `driver.cdp.getErrors()` empty; `driver.stop()` in `finally`; write one screenshot under `docs/screenshots/`.
  - `tests/e2e/fleet-manifest.json` — append the new entry (`kind:"focused"`), bump `counts.total`/`counts.focused`; `tests/e2e/README.md` — counts, focused group list, how-to. In the same change, register the four orphan scripts listed in H-03 and bump the counts to 80 (75 + new) — or, if the lead prefers a separate commit, record the four as a CI failure.
  - Optional second focused proof, same owner: `tests/e2e/jungen-umbra-stage.mjs` — world travel to the Mädchen yard, wait for `[data-jungen-umbra-loaded="1"]`, assert the Umbra label/roster/pickable, zero console errors. If this grows, split it into W2-HARNESS-115-02.
- **Acceptance (commands).**
  1. `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --filter="jungen-shadow-proof"` (or direct `node tests/e2e/jungen-shadow-proof.mjs`) → exit 0 on default GPU without `SWIFTSHADER`, the new file alone, ≥10 real-state assertions, 0 CDP errors.
  2. `./node_modules/.bin/tsx --test src/game/saveSystem.test.ts` → exit 0 including the new round-trip case.
  3. `npm run --silent test:parity` → exit 0, summary line shows the new totals (only the saveSystem rows + baselines moved).
  4. `node -e` manifest-vs-disk check → disk count === manifest `counts.total`, zero orphans (all four old orphans + the new proof listed).
  5. `npm run lint` → 0; `node --check tests/e2e/jungen-shadow-proof.mjs` → 0.
  6. Optional stage proof: its own focused E2E exits 0 with `data-jungen-umbra-loaded="1"` and 0 console errors.
- **Out of scope.** Wiring a mission-board UI panel or App handlers (`onOutbidJungenMission`/`onResolveJungenMission`) — no component exists today, so the E2E must not pretend to click one; the engine, its unit tests and their manifest rows unchanged; no 3D artist/GLB rebuild; no doctrine edits; no change to parity or gate logic; no edits to other seats' reports; only the listed test/doc/save/copy files.
- **Runner-up.** **W2-HARNESS-115-02 — mission board UI + E2E.** Add the Polity lineage mission-board panel with `data-testid` per offer and the two App handlers, then a focused E2E that opens the board, outbids one offer, resolves one mission and asserts the ledger/chronicle/patron favour. Also add a `jungen-shadow-seizure` verb to `verb-smoke-manifest.mjs` so `npm run smoke:verbs` catches a dead Advance-Cycle hook. Ranked below W2-HARNESS-115-01 because it cannot be tested before a UI exists.

## Confidence

**High** for everything measured this seat: the parity summary and PARITY OK, the 56 passing Jungen cases, the `normalizeJungenRecord` probe output, the 75-vs-71 manifest drift and the zero Jungen matches in `tests/e2e/`. **Medium** for the "no UI path to the mission board" conclusion: it rests on grep with an explicit name list plus reading PolityView/App imports; a dynamically spread handler would be missed, though none appeared. **Medium** for H-04/H-05 severity: both code paths exist and are unit-pinned, but whether they render correctly today is exactly what was not observed in a browser.

Unverified:

- Did not run any E2E, Chrome/CDP/browser session, `npm run smoke:verbs`, `npm test` (full), `npm run lint`, `npm run build`, Blender/GIMP, or any LLM call. "No browser proof" means no committed test was found in the tree — it does not claim I tried a browser run and it failed.
- Did not verify the four unregistered `.mjs` files still pass or whether they are stale; only that they are tracked and absent from the manifest.
- Did not verify every historical wave against the fleet manifest; measured disk vs manifest at 07:40 only.
- Did not read every line of `jungenMissionBoard.ts` (1092 lines) or `saveSystem.ts` (2230 lines); read the headers, export signatures and the normalizer return; the board's UI absence is grep-based.
- Did not test the Jungen strike/roll end-to-end against a seeded save myself; the E2E recipe is a design for the W2 task, not implemented here. Whether the seeded heir passes the graduation gate at that save's cycle is left to the task owner to confirm against `jungenEngine.ts:131–200`.
- Wave 115 was mid-flight at read: `docs/gamedev-team/wave-115/` was empty, so this report speaks only from the workspace state and the Wave-113/114 reports.

Only file written is this report. No app/tests/git changes.
