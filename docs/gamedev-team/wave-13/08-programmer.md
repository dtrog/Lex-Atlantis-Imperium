# Wave 13 — Programmer Review

## Verdict
Conditional pass. The Domus ceremony theatre is real and correctly wired to the engines — state is written before the overlay opens, the copy engine is pure and tested, and the War Table "retirement" in CLAUDE.md is stale narration (the table was restored at Magistrate+ and the save coercer agrees). The one thing that must not ship unexamined is the GPU story: the chamber reuses one renderer but allocates a fresh 1024² shadow target per mount and never frees it, and the E2E proves five rites only by relaunching Chrome after the third. Grade: B− for production-code correctness, **test-truth caveat** on the five-rite claim.

- Wiring is not the weak point. The rerun of the focused suite was **12 pass / 0 fail**; a save-normalizer probe reproduced a real `lastPetDose` throw from a malformed `dosed` field.
- The War Table is playable again from Magistrate rank. Comments and CLAUDE.md that say it is "filtered out" / "redirected to world3d" are stale (see P-05).
- Dead-code labels are half right: `DiceRollOverlay` is genuinely imported nowhere; `BeastBreeding3D` is live and must not be deleted (P-06).

## Evidence inspected
Source — Domus theatre:
- `src/components/DomusCeremony3D.tsx:32-44` — module-level `sharedRenderer`; `getSharedRenderer()` replaces it when the context is lost.
- `src/components/DomusCeremony3D.tsx:71-89` — phase clock (`AT = {one:0, two:2.4, three:4.8}`, `DONE_AT = 6.6`), deps `[kind, actorName, targetName, title]`.
- `src/components/DomusCeremony3D.tsx:91-97` — Escape closes only after `done`.
- `src/components/DomusCeremony3D.tsx:99-148` — scene build: camera, `getSharedRenderer()`, `configureCinematicRenderer(renderer,{exposure:1.45})`, the key `DirectionalLight` with `shadowizeLight(key,{size:1024})`, rim, glow, dust.
- `src/components/DomusCeremony3D.tsx:372-398` — rAF loop, `ResizeObserver`, cleanup (`rig.dispose()`, `disposeSceneResources(scene)`, canvas removal, renderer kept).
- `src/components/DomusCeremony3D.tsx:407-465` — full-screen DOM overlay, `role="dialog"`, `aria-modal`, `z-[70]`, test ids.
Source — copy engine and pets:
- `src/game/domusCeremony.ts:11-28` — `DomusCeremonyKind`, `DomusCeremonyScene`.
- `src/game/domusCeremony.ts:55-143` — `domusCeremonyCopy` (ledger rows, luck check, three beats per kind).
- `src/game/domusCeremony.ts:146-164` — listener set, `announceDomusCeremony`, `subscribeDomusCeremony`, `clearDomusCeremonyListeners`.
- `src/game/domusPets.ts:21-23, 50-54, 57-90, 93-96` — `domusPets`, `DOSE_EFFECTS`, `dosePet`, `lastPetDose`.
Source — App and hub wiring:
- `src/App.tsx:498-499` — `domusCeremony` state + subscription effect.
- `src/App.tsx:4725-4727` — overlay rendered with `{...domusCeremony}`; placement before Zersetzung/Torture in the DOM.
- `src/App.tsx:628-640` — theater clamp effect (legacy `wartable` → `world3d`/`polity`).
- `src/App.tsx:2694` (office), `:2801` (spouse discipline), `:2832` (adultery), `:2989` (slave discipline) — all announce after the engine call and `setCampaign`.
- `src/App.tsx:2173-2174, 2425-2430, 4002` — `visibleTheaters = allowedTheaters`, nav group, `WarTableView` still mounted.
- `src/components/HouseholdHubPanel.tsx:31-32` imports, `:139-153` brawl, `:157-192` `requestDose` confirm path, `:418-465` pets card (`:429` renders `lastPetDose(pet)`), `:682-693` `RiteOfConsequence`.
Source — saves, progression, rendering support:
- `src/game/saveSystem.ts:1065-1075` — pets normalizer.
- `src/game/saveSystem.ts:1496-1505, 1532-1549` — `VALID_THEATERS` and theater coercion.
- `src/game/types.ts:539-573` (`BeastCompanion`: `tamed` 544, `dosed` 568), `:2922` (`SubstanceId = 'soma' | 'nectar' | 'dust'`).
- `src/game/viceEngine.ts:235-237` — `substanceLabel` indexes `SUBSTANCE_META` unguarded.
- `src/game/progressionGuide.ts:179-211` — stage thresholds, theater lists (comment 183-185 stale), `canAccessStageTheater`.
- `src/components/scene3d/atmosphere.ts:47-57` (`configureCinematicRenderer`), `:60-77` (`shadowizeLight`).
- `src/components/scene3d/disposeSceneResources.ts:1-50` — geometry/material/texture disposal, no lights.
- `src/components/scene3d/rigFactory.ts:1323` — `buildArticulatedHumanoid` definition.
- `node_modules/three/package.json` (0.174.0); `.../WebGLShadowMap.js:140-151` (target allocation); `.../lights/LightShadow.js:238-248` (`dispose`).
Source — dead-code grep:
- `DiceRollOverlay`: only `src/components/DiceRollOverlay.tsx` itself matches in `src/`.
- `BeastBreeding3D`: `App.tsx:304, 488, 3136, 4721`; `PolityView.tsx:279, 472, 6950`; `EugenicsExperiment3D.tsx:18` (type import).
- `getSharedRenderer` / `sharedRenderer`: only `src/components/DomusCeremony3D.tsx`.
Tests and E2E read:
- `tests/e2e/domus-ceremonies.mjs:1-533` — header promise, `evaluateRetry` 49-61, restart block 407-456.
- `tests/e2e/app-driver.mjs:152-155` (`relaunchBrowser`), `:183-253` (`resetAndBoot`), `:271-278` (stage defaults), `:338, 695, 747` (War Table clicks).
- `tests/e2e/war-table-return.mjs:1-125`; `overhaul-playthrough.e2e.mjs:191, 231, 640-671`; `civic-role-open-world.mjs:54-55`.
- `src/game/domusCeremony.test.ts` (5), `domusCeremonyWiring.test.ts` (2), `domusPets.test.ts` (5), `saveSystem.test.ts:236-251, 351-373, 471`.
Docs read:
- `docs/civic-life-and-quarter.md:283, 291`; `docs/civic-art-direction.md:339`; `CLAUDE.md`; `docs/gamedev-team/README.md`; `docs/gamedev-team/REPORT_TEMPLATE.md`; `.agents/skills/lex-gamedev-team/SKILL.md`.
Commands run and actual result:
- `./node_modules/.bin/tsx --test src/game/domusCeremony.test.ts src/game/domusCeremonyWiring.test.ts src/game/domusPets.test.ts` → **12 pass / 0 fail**, duration 1352.7 ms.
- Read-only `tsx -e` probe (`createInitialCampaign` + `normalizeCampaign`, no file written): `tamed missing stays: undefined`; `dosed preserved: "garbage"`; `loyalty normalized: 50`; `domusPets ids: [ 'p2' ]`; `lastPetDose THROWS: Cannot read properties of undefined (reading 'label')`.
- `git status / log`: HEAD `73c8ba8`; the Domus files, tests/e2e and docs were already modified or untracked before this review.

## What is strong (keep)
- **State before theatre.** Every announce site calls the engine + `setCampaign` first, then `announceDomusCeremony` (App.tsx:2694, 2801, 2832, 2989; HouseholdHubPanel.tsx:139-153, 157-192). The overlay is purely visual; closing or losing it cannot lose an outcome.
- **Announcer hygiene.** `domusCeremony.ts:146-164`: module-level listener set, `window` guard for non-DOM contexts, iteration over a copy, unsubscribe returned to `useEffect`, `clearDomusCeremonyListeners()` test hook. No React import, no DOM call at import time.
- **Copy engine is pure.** `domusCeremonyCopy` (domusCeremony.ts:55-143) is directly unit-tested for all four kinds and blank-name defaults; it needs no browser.
- **Overlay layering is coherent.** Chamber is `z-[70]` (DomusCeremony3D.tsx:415), above `RiteOfConsequence` at `z-[60]`; the rite prompt is cleared before `execute()` so the two never co-mount in the reviewed flows.
- **War Table restoration is implemented consistently.** `progressionGuide.ts:190` includes `'wartable'` at magistrate+; `App.tsx:2174` no longer filters it out; `App.tsx:628-640` and `saveSystem.ts:1532-1549` coerce an out-of-stage `wartable` request to `world3d`/`polity`. `war-table-return.mjs` is a real focused proof.
- **Save coercion for theaters is conservative** (`saveSystem.ts:1532-1549`): invalid theater → `polity`; `'combat'` only when a fight is active; legacy pre-Magistrate `wartable` repaired, not trusted.

## Findings
| ID | Sev | Evidence (`file:line` or measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| P-01 | P1 | `DomusCeremony3D.tsx:388-398` cleanup disposes rigs + `disposeSceneResources(scene)` only; `:139-142` creates a shadow-casting key light per mount; `disposeSceneResources.ts:1-50` never touches lights; three 0.174 `WebGLShadowMap.js:140-151` allocates a new `WebGLRenderTarget` per light and `LightShadow.js:238-248` needs `shadow.dispose()` | Every ceremony mount on the persistent shared renderer leaks a 1024×1024 shadow render target (and its GPU memory). Unbounded on a long session; plausible contributor to the headless stall the E2E works around | On cleanup traverse `scene` for lights with `castShadow` → `light.shadow.dispose()`; on context-loss replacement dispose the old renderer (`renderer.dispose()`, `forceContextLoss()`) before nulling. Add a cleanup assertion or a repeated-mount probe |
| P-02 | P1 | `tests/e2e/domus-ceremonies.mjs:407-456`: comments say three back-to-back chambers are the most the headless GPU tolerates, then `driver.relaunchBrowser()` + re-inject archive + Quick Resume before rites 4–5; `domus-ceremonies.mjs:49-61` retries one CDP evaluate up to 4 times | The five-rite claim is not proven in one session; the test also passes if the 4th chamber would wedge a real user after three ceremonies. Retry helper can mask slow/hung frames | Delete the restart block; run all five rites in one browser session. If it fails, fix the renderer/shadow leak (P-01) rather than resetting Chrome |
| P-03 | P2 | `saveSystem.ts:1065-1075` spreads each pet: only `combatXp`, `combatLevel`, `loyalty` coerced (`tamed` and `dosed` pass through verbatim); `domusPets.ts:68` spreads `pet.dosed`; `domusPets.ts:93-96` indexes it; probe above reproduced the throw | A hand-edited/corrupt import with `dosed: "garbage"` or non-boolean `tamed` survives normalization; `lastPetDose` throws during HouseholdHub render (`HouseholdHubPanel.tsx:429`), blanking the Domus panel on first mount | Normalize in the pets normalizer: `tamed = pet.tamed === true`, `dosed = Array.isArray → filter entries with substance in soma\|nectar\|dust and finite cycle, else []`; default `stats`; harden `lastPetDose`/`dosePet` against non-arrays |
| P-04 | P2 | `DomusCeremony3D.tsx:407-415` dialog has `role="dialog" aria-modal="true"` but no focus trap, no initial focus, no focus restore on unmount, no body scroll lock; Escape works only after `done` (`:91-97`) and the close button is `disabled` until then (`:437-445`) | Keyboard/AT user can tab behind the modal to the obscured city; focus is not returned to the triggering control; during the 6.6 s rite the only escape is wait | Move focus to the dialog (or close button) on mount, trap Tab inside, restore the previously focused element on close, lock body scroll while open; keep Escape disabled until done |
| P-05 | P2 | `progressionGuide.ts:183-185` comment and `CLAUDE.md` "Civic design frame" still say War Table is filtered from nav and `wartable` routes/saves redirect; actual code restores it at Magistrate+ (`progressionGuide.ts:190`, `App.tsx:2174, 2425-2430`, `saveSystem.ts:1532-1549`, `war-table-return.mjs`) | A future wave reading the contract will "re-hide" a working feature or write tests against the wrong contract; docs are rendered in-game and are claimed to be gameplay truth | Rewrite the three stale statements: hidden below Magistrate, restored at Magistrate+, only pre-rank `wartable` saves repaired to `world3d`; keep `war-table-return.mjs` green |
| P-06 | P3 | `src/components/DiceRollOverlay.tsx` (2,518 bytes) imported nowhere in `src/` (grep); `diceRoll.ts` engine is live (`domusCeremony.ts:1,64`, `rollToFace`). `BeastBreeding3D` is live: `App.tsx:304,488,3136,4721`, `PolityView.tsx:279,472,6950`, `EugenicsExperiment3D.tsx:18` | Cleanup-by-guess risk: deleting `BeastBreeding3D` breaks the breeding lab; leaving `DiceRollOverlay.tsx` clutters but is harmless and already documented as retired (`civic-life-and-quarter.md:291`) | Optionally delete only `DiceRollOverlay.tsx` in a cleanup task after confirming zero imports; do not touch `BeastBreeding3D` or `diceRoll.ts` |
| P-07 | P3 | `domusCeremonyWiring.test.ts:1-46` asserts source regex for handlers, the App subscription/render strings, AT/DONE_AT constants and test ids; `domusPets.test.ts` includes a source-regex hub test | The "wiring" test passes if any handler is reachable only via an impossible branch or if the overlay never opens at runtime; it is a tripwire, not behavioural proof | Keep as cheap tripwire; rely on one-session E2E for behaviour. Add a small behavioural unit test for `announceDomusCeremony` overwrite/unsubscribe semantics if the queue gains behaviour |
| P-08 | P3 | `DomusCeremony3D.tsx:89` clock deps `[kind, actorName, targetName, title]` omit `detail`, `roll`, `cost`; `domusCeremony.ts:146-152` has no queue, last announce wins; `App.tsx:2989` reads `slave` from the pre-update `campaign` snapshot | A second same-kind/same-target announce while the chamber stays mounted would not restart the phase clock; two announcers in the same tick would silently drop the first. No current UI path reaches this (overlay covers the triggering controls) | Include `detail`/`roll`/`cost` in the clock deps and key the scene/mount on a monotonically increasing announce id; or document "one at a time" as an invariant |
| P-09 | P3 | `docs/civic-art-direction.md:339` calls `DomusCeremony3D` "(canvas 2D)" and cites "2,173 unit tests"; the component is Three.js WebGL (`DomusCeremony3D.tsx:104-148`) and no full-suite count was run in this review | Docs the player reads misdescribe the rendering path; a test count that wasn't re-measured ages badly | Fix to "Three.js WebGL chamber on a shared renderer, full-screen DOM overlay"; cite the focused 12/12 run (or a fresh full-suite count) instead of a fixed total |

Severity: P0 crash/data loss/exploit · P1 breaks the primary loop (here: the chamber sequence claim and its GPU path) · P2 real but recoverable or a11y/test-truth · P3 hygiene. Per-finding confidence is in the last section.

## Wiring map (as built)
| Trigger | Engine call | Announce | Overlay |
| :--- | :--- | :--- | :--- |
| Submit Application for Legifer (`App.tsx:2694`) | `onApplyOffice` → office state | `kind:'office'`, title/latin title, fee as `cost`, ethics/tyranny deltas | Office chamber |
| Spouse "Discipline" (`App.tsx:2801`) | `onDisciplineSpouse` | `kind:'discipline'`, target spouse, detail `the rod`, `roll: res.roll` | Discipline chamber |
| "Adultery" (`App.tsx:2832`) | `attemptAdulteryCore(campaign, first living slave)` | `kind:'adultery'`, target slave, `roll: res.roll` | Adultery chamber |
| Slave discipline `work_harder`/`eat_less` (`App.tsx:2989`) | `disciplineSlave` → `setCampaign` | `kind:'discipline'`, detail `the lash — harder labour` / `reduced rations`, no roll | Discipline chamber |
| Hub "Dose slave" → confirm (`HouseholdHubPanel.tsx:157-192`) | `consumeSubstance(current,id,target)` on confirm | `kind:'dose'`, `detail: substanceLabel(id)` | Dose chamber |
| Hub brawl buttons (`HouseholdHubPanel.tsx:139-153`) | `brawlHouseholdMember` | `kind:'discipline'`, detail per target (`the open hand`/`the rod`/`the lash`) | Discipline chamber |

Notes: positive slave modes (`work_harder`, `eat_less`) are announced as "household care, not punishment" in source — the test asserts the guard; the hub dose preview (`consumeSubstance` on a clone) is not persisted until confirm; the rite prompt closes (`setRitePrompt(null)`) before `prompt.execute()`, so the z-60 modal is gone when the z-70 chamber appears.

## War Table restoration: code vs contract
- **Code (truth):** `getAllowedTheatersForStage` includes `'wartable'` for `magistrate`, `domus`, `hegemon`, and the default branch (`progressionGuide.ts:190`); `App.tsx:2174` sets `visibleTheaters = allowedTheaters` (no filter); the nav group includes `'wartable'` (`App.tsx:2425-2430`); `WarTableView` is rendered at `App.tsx:4002`; `canAccessStageTheater(campaign,'wartable')` guards tab entry; `saveSystem.ts:1532-1549` maps a pre-rank `'wartable'` save to `'world3d'`. E2E: `war-table-return.mjs` drives the tab at Magistrate; `overhaul-playthrough.e2e.mjs:191/231` asserts hidden-at-citizen, shown-higher; `civic-role-open-world.mjs:54-55` says "must stay hidden below Magistrate".
- **Narration (stale):** `progressionGuide.ts:183-185` comment — "legacy 'wartable' entry … App.tsx hides it from every player-facing navigation surface and redirects it"; `CLAUDE.md` Civic design frame — "The War Table tab is filtered out of the nav and legacy `wartable` routes/saves redirect to `world3d` … new `siege`/`assassination` launches are rejected." Neither matches the current code. This is a documentation-truth defect, not a gameplay one: the live behavior is "playable again at Magistrate+; only pre-rank saves repaired".
- **Risk if left:** a future wave implementing the written contract would re-hide a shipped feature or write a test that expects the wrong stage gate; docs are served in-game as gameplay.

## Save normalization: what is and isn't repaired
- The pets normalizer (`saveSystem.ts:1065-1075`) only coerces `combatXp`, `combatLevel`, `loyalty` and keeps the record if it has a string `id`; every other field is spread verbatim. `tamed` and `dosed` are not validated.
- `domusPets` filters on truthy `pet.tamed` (`domusPets.ts:21-23`), so a legacy/edited pet with `tamed: "false"` (truthy string) is admitted and `tamed: undefined` is silently hidden.
- `lastPetDose` reads `pet.dosed?.[pet.dosed.length - 1]` and calls `substanceLabel(last.substance)`; a non-empty non-array `dosed` (e.g. a string from a hand-edited export) yields a character, `SUBSTANCE_META[undefined]` is undefined and `.label` throws. This executes inside the HouseholdHub render (`HouseholdHubPanel.tsx:429`), so a corrupt import can blank the Domus panel on open. The probe above reproduced the exact error.
- `dosePet` spreads `pet.dosed ?? []` (`domusPets.ts:68`) — the same non-iterable throws before any ledger write.
- Theater normalization, by contrast, is defensive (`saveSystem.ts:1532-1549`): bad values fall back to `polity`; `'combat'` only survives with an active fight. This is the pattern pets should follow.

## E2E browser-restart workaround: what the test proves
- Header promise: five rites, three 2.4 s beats each, leave locked until the third, autosave, screenshots "of all four kinds".
- Actual run: office, dose, adultery (three chambers); at `domus-ceremonies.mjs:407-414` the comment states "Three back-to-back WebGL chambers are the most the headless GPU process tolerates before a fourth canvas stalls it", then the script saves the raw autosave, `driver.relaunchBrowser()`, `resetAndBoot('', {clearStorage:false})`, re-injects the archive, reloads, clicks `Quick Resume`, and only then runs the two discipline rites and the final autosave assertions.
- What that does prove: outcomes from the first three survive a browser restart and are restored from localStorage — a useful persistence check.
- What it does not prove: four or five chambers in one session; that a real player with a warm GPU process will not stall on the 4th chamber; that the shared-renderer reuse works for the full ceremony sequence. `evaluateRetry` (lines 49-61) retrying a CDP evaluate up to 4 times with 250 ms sleeps exists because "the chamber's second Three.js scene can make one CDP evaluate exceed 15 s" — it can also hide the very stall the comment describes.
- Verdict on the workaround: acceptable as a persistence regression test, not as the acceptance proof for the ceremony sequence. P-02 is about the claim, not about dishonesty: the comment is explicit.

## Dead code ledger
| Symbol | Status | Evidence | Action |
| :--- | :--- | :--- | :--- |
| `DiceRollOverlay.tsx` (2,518 bytes) | Dead component, no imports in `src/` | grep; docs already call it retired (`civic-life-and-quarter.md:291`, `civic-art-direction.md:339`) | Optional delete in cleanup after a zero-import confirmation; not needed for Wave 2 |
| `diceRoll.ts` engine (`rollToFace`) | Live | imported by `domusCeremony.ts:1,64`; `roll` feeds the ledger | Keep |
| `BeastBreeding3D` | Live, not dead | `App.tsx:304` import, `:488` state, `:3136` `setBeastLab3D` handler, `:4721` render; `PolityView.tsx:279, 472, 6950`; type import `EugenicsExperiment3D.tsx:18`; source tests `wave43StrainsAndHumiliations.test.ts:417`, `docParityRegistry.test.ts:9739` | Do not delete; a cleanup-by-grep deletion here would break the breeding lab |
| `EugenicsExperiment3D` / `BeastZoo3D` etc. | Out of scope | not touched by this review | none |

## Perf risk accounting
- **Context reuse (good intent).** `getSharedRenderer` keeps one canvas for every rite; only the scene, rigs, geometries, materials and textures are rebuilt per mount. This is the right direction for the headless GPU problem.
- **Shadow render target per mount (leak).** `key` is a `DirectionalLight` with `castShadow` via `shadowizeLight(key,{size:1024})` (`DomusCeremony3D.tsx:139-142`). three 0.174's `WebGLShadowMap` creates a `WebGLRenderTarget` on first use and only disposes it when the same light's size/mode changes; `LightShadow.dispose()` is the public release. `disposeSceneResources` traverses meshes only. Because the renderer persists, each mount's 1024² target stays allocated in the renderer's properties map with no way to reach it from the old scene. This is the single concrete memory leak found.
- **Context-loss replacement (leak).** At `DomusCeremony3D.tsx:40-41` a lost context causes a new `WebGLRenderer` to be assigned over the old one without `dispose()`/`forceContextLoss()`. The old canvas/renderer keeps its GL resources until GC of the context.
- **Not measured:** no draw-call count, GPU memory read, or rAF cadence measurement was taken; the 4th-canvas stall is quoted from the E2E comment, not reproduced here.
- **Rig cost:** `buildArticulatedHumanoid` is a multi-part procedural rig (rigFactory.ts:1342 onward); three actors per chamber (sovereign + target + councillor in office/dose) plus ~18 materials and 280 dust motes — plausible frame cost but no triangle tally was run. `antialias: true` on a shared renderer is reasonable.

## Repro notes
- **P-03.** `tsx -e` with `createInitialCampaign({name:'Valerius Corvus', gender:'male', roleId:'arbitrator', companionId:'sentinel', sigilId:'aquila', traitIds:['ascetic_jurist','silver_tongued']})`, then override `pets:[{id:'p1',…,no tamed},{id:'p2',name:'Bad',tamed:true,dosed:'garbage',loyalty:'NaN',stats:{},species:'hound'}]`, then `normalizeCampaign`. Result: `tamed` stays `undefined`, `dosed` stays `"garbage"`, `loyalty` becomes 50, `domusPets` returns only `p2`, `lastPetDose(n.pets[1])` throws `Cannot read properties of undefined (reading 'label')`.
- **P-01 path.** Mount → `getSharedRenderer()` (same object every time) → `configureCinematicRenderer(renderer,{…})` enables shadows → `shadowizeLight(key,{size:1024})` → first render allocates `key.shadow.map` → unmount runs `disposeSceneResources(scene)` which disposes geometries/materials/textures only → next mount creates a new light and a new target. The old target is unreachable from JS but still owned by the renderer's properties map.
- **P-02 path.** The header promises five rites; the body starts three (office, dose, adultery), then at line 414 relaunches Chrome and restores the autosave archive before disciplines 4 and 5. No assertion covers "4th chamber in the same process".
- **P-04 path.** `DomusCeremony3D.tsx` is rendered at App root (`App.tsx:4725-4727`) alongside the city; the modal div has no `tabIndex`, no focus call, no `aria-live`, and the only key handler is the `Escape` listener gated on `done`. Tab from the close button leaves the overlay.

## The questions, answered directly
- **Domus ceremony wiring — real or narration?** Real. Six announce sites exist (four in App, two in the hub); every one fires after the engine call and `setCampaign`; the announcer is a plain module-level set with no React dependency and the App subscription effect is unconditional.
- **Overlay — reliable?** Yes for state, weak for access: the chamber is a full-screen `z-[70]` DOM modal over the city with a Three.js canvas inside, not a 2D canvas and not a city cutscene; it cannot lose an outcome because the outcome is already in campaign state. It has no focus trap, no focus restore and no scroll lock, and its only escape waits for `done` (6.6 s).
- **War Table restoration — shipped or reverted?** Shipped. Hidden below Magistrate, visible and playable at Magistrate+, with `WarTableView` re-mounted and save coercion repairing only pre-rank `wartable` saves. The contract text in `CLAUDE.md` and the `progressionGuide.ts:183-185` comment is what reverted, not the code.
- **Save normalization — safe?** For theaters, yes. For pets, no: `tamed`/`dosed` pass through `normalizeCampaign` untouched, and a non-array `dosed` makes `lastPetDose` throw inside the Domus render path. Only corrupt/hand-edited imports reach it, so it is P2, not P1.
- **E2E browser-restart workaround — acceptable?** As a persistence test, yes; as proof of the ceremony sequence, no. Three rites run, then the script relaunches Chrome and restores the autosave before the last two; the five-rite claim was never exercised in one process and the retry helper can mask the very stall the comment describes.
- **Dead code — what is actually dead?** Only `DiceRollOverlay.tsx` (zero imports; pending optional cleanup). `diceRoll.ts` is live via `rollToFace`; `BeastBreeding3D` is live through the App handler and Polity button; `domusPets.ts` and the hub pets card are live.
- **Performance risk — what is real?** The per-mount 1024² shadow render target on a renderer that is never disposed; the lost-context renderer replacement that drops the old renderer without dispose; plus the unmeasured GPU cost of a fresh procedural rig triple per chamber. The shared canvas itself is the mitigation, not the risk.
- **The one next fix:** prove the chamber survives all five rites in one browser session and dispose the shadow target/lights per mount (W2-DOMUS-01); if the 4th chamber still stalls, fix the renderer, not the test.

## Wave-2 task
### W2-DOMUS-01 — Prove five rites in one session and release the chamber's GPU targets
- **Goal:** A player who enacts office investiture, a dosed cup, an adultery, and two disciplines in one sitting gets all five chambers without a browser restart, and the renderer's GPU memory stops growing per ceremony.
- **Files:** `src/components/DomusCeremony3D.tsx`, `src/components/scene3d/disposeSceneResources.ts`, `tests/e2e/domus-ceremonies.mjs`.
- **Acceptance:**
  1. `tests/e2e/domus-ceremonies.mjs` runs all five rites in one Chrome session: no `driver.relaunchBrowser()`, no localStorage re-injection, no Quick Resume mid-run; the final autosave assertions and the per-rite chamber assertions stay.
  2. In `DomusCeremony3D.tsx` cleanup, every shadow-casting light in `scene` has `light.shadow.dispose()` called before the light is dropped; when `getSharedRenderer()` replaces a lost-context renderer it calls `dispose()` (and `forceContextLoss()`) on the old one. If `disposeSceneResources` is the chosen home, it disposes lights/shadows it finds rather than leaving them to the caller.
  3. Focused suites stay green: `./node_modules/.bin/tsx --test src/game/domusCeremony.test.ts src/game/domusCeremonyWiring.test.ts src/game/domusPets.test.ts` → all pass; `node tests/e2e/run-e2e.mjs --filter=domus-ceremon` passes without the restart path. If the single-session run still stalls at the 4th chamber, the task is not done: capture the CDP/console error and fix the renderer, not the test.
  4. A short comment at the top of the chamber explains the shared-renderer lifetime and why the shadow target is freed per mount.
- **Out of scope:** save-normalizer changes for pets (P-03), War Table docs/comment fixes (P-05), deleting `DiceRollOverlay.tsx` (P-06), new ceremony kinds, redesign of beat timing or copy.
- **Runner-up / next:** **W2-SAVE-01** — normalize `BeastCompanion.tamed`/`dosed` in `saveSystem.ts:1065-1075`, guard `lastPetDose`/`dosePet`, add the crafted-pet normalization test; then fix the stale War Table contract text (P-05).

## Confidence
- **High:** Domus wiring order and announce sites (read all four App call sites + two hub helpers); `DiceRollOverlay` has zero imports and `BeastBreeding3D` is live; War Table restoration code path (progression arrays, nav, save coercion, two E2E files); focused suite 12/12 (ran it).
- **Medium-high:** P-03 crash path (reproduced against the real `normalizeCampaign` + `lastPetDose`; only reachable via corrupt/hand-edited import, not via the UI).
- **Medium:** P-01 leak (code path is definite in three 0.174, but no GPU-memory counter was sampled); P-04 focus/scroll gaps (read the JSX and the Escape effect; no screen-reader session run).
- **Low-medium:** P-08 is structural only; no reachable trigger was found in the current UI.
- **Per finding:** P-01 medium (unmeasured memory, certain code path) · P-02 high (file read verbatim) · P-03 high (reproduced throw) · P-04 medium-high (JSX read) · P-05 high (four code sites vs two prose sites) · P-06 high (grep + App/Polity imports) · P-07 high (test source read) · P-08 low-medium (structural) · P-09 medium (docs vs component import).
- **Unverified:** no `npm run lint`, no `npm test` full suite, no E2E run in this review (read-only seat; the E2E takes a browser). The "4th canvas stalls" claim is taken from the E2E comment, not reproduced here. `rigFactory.ts` was read only around its definition, not fully counted for triangle cost. Docs/civic-life-and-quarter.md was inspected only at lines 283, 291. No visual screenshot of the chamber was viewed.
- Read-only footer: Only file written is this report. No app/tests/git changes.
