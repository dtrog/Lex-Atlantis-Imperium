# Wave 117 — Red Team + Testing: the ladder is clickable, the strike never seals, and the stage is not the citadel

## Verdict

**Fail — the ladder is not yet earned, and it is not yet in the citadel.** Wave 116 made the Junge rite ledger real, persisted and visible, and the E2E lane proves a seeded campaign survives a reload with its rites and strike ledger intact. But the live ladder still lets a player reach Junge · Elite with four zero-cost button clicks aimed at the boy himself, the one bridge meant to make a landed strike seal a rite is unreachable for every possible state, the shadow seizure never seals a rite and can name a guard with no state effect at all, and neither the Mädchen strike palette nor any Junge act opens a staged 3D moment inside the walked world.
- **Junge Elite is free.** `src/App.tsx:3929-3944` calls `performJungenRite(campaign, heirId, kind)` with no proof; `src/game/jungenEngine.ts:324-337` falls back to `heirId` as target; `src/components/JungenOperationsPanel.tsx:371-384` shows no target, cost or confirmation. A read-only probe sealed 4/4 rites, darkness 0 → 65, stored `targetId: 'heir_j'`.
- **The strike → rite bridge never fires.** `src/game/jungeTargetOps.ts:466-472` requires a graduate; `src/game/jungenEngine.ts:303-305` refuses graduates; so `src/game/jungeTargetOps.ts:555-562` can never succeed. Probe: a normalized legacy graduate landed a Zersetzung and gained darkness, with no rite written.
- **Seizure does not do what the doctrine says.** `src/game/jungenEngine.ts:563-639` writes a `kind: 'seizure'` operation only — no mind rite is ever sealed — and the guard branch returns the state unchanged (`:552`) while still writing an operation and chronicle entry. It runs only on cycle advance (`src/game/strategyEngine.ts:4833`), yet the panel promises seizure at the ledge (`src/components/JungenOperationsPanel.tsx:346-349`).
- **Mädchen gates disagree.** `src/game/madchenTraining.ts:98-111` wants any one discipline at level 4 plus four bloods and ignores `trainingCycles`; `doctrine/atlantis-maedchen.md:63` says four drill cycles and all four bloods. `src/game/madchenRampage.ts:157-184` graduates a daughter with zero of either discipline and pays no purse.
- **The 3D stage is a separate fullscreen renderer, not the citadel.** The strike palette handlers set no scene (`src/App.tsx:3885-3903`, `:3911-3928`); `Zersetzung3D` is only reachable from Polity's propaganda button (`src/components/PolityView.tsx:3291` → `src/App.tsx:3484-3487`). Both overlays mount their own `THREE.Scene` and camera under a `fixed inset-0 z-[70]` frame (`src/components/MadchenStrikeCinematic3D.tsx:95-104`, `:323`; `src/components/Zersetzung3D.tsx:49-57`, `:344`).
- **What holds.** Save round-trip is real (verified after Quick Resume in `tests/e2e/jungen-shadow-proof.mjs:608-640`), the severity ladder matches doctrine (`src/game/madchenStrikeCine.ts:37`, `:47-54` vs `doctrine/atlantis-maedchen.md:64`), and strike rolls are seeded and deterministic (`src/game/jungeTargetOps.ts:501-502`).

## Evidence inspected

- `docs/gamedev-team/wave-117/00-brief.md:1-82` — question, Wave 116 claims, seat contract.
- `doctrine/atlantis-maedchen.md:9-24`, `:55-67` — four bloods, rampage-as-Elite, the "four drill cycles" gate, severity and stage contract.
- `doctrine/atlantis-jungen.md:76-96`, `:118-129`, `:341-359` — seizure (threshold 85, "executes one dark rite", reset 25–50), the four mind rites and their required verbs, splicing and graduation.
- `src/game/jungenEngine.ts:1-689` — constants, training, graduation, `performJungenRite`, darkness, psychiatrist, seizure, gang.
- `src/game/jungeTargetOps.ts:1-589` — strike table, `rollJungeDarkness`, target list, `jungeStrike`, success application, the auto-seal block.
- `src/game/madchenTraining.ts:98-111`, `src/game/madchenRampage.ts:145-194`, `src/game/madchenEngine.ts:104-192`, `src/game/madchenBloodRites.ts:201-338` — Mädchen graduation gate, rampage resolution, blood-rite records.
- `src/game/saveSystem.ts:1470-1779` — mission-board normalization, `normalizeJungenRecord`, legacy-graduate rule, gang cleanup.
- `src/components/JungenOperationsPanel.tsx:280-400`, `:444-574`, `src/components/SchoolStrikePanel.tsx:48-115`, `:214-312`, `src/game/jungenBoardUi.ts:107-136` — what the player is actually offered.
- `src/App.tsx:3820-4010`, `:5310-5325`, `:3478-3495`, `:1440-1470` — handlers, mounts, Mädchen rite bout setup.
- `src/components/MadchenStrikeCinematic3D.tsx:24-31`, `:59-104`, `:123-189`, `:281-323`; `src/components/Zersetzung3D.tsx:19-70`, `:232-232`, `:306-344`; `src/game/madchenStrikeCine.ts:37-135` — the overlays and what they cost.
- `src/components/ImperiumWorld3DView.tsx:464-500`, `:1187-1198`, `:1287-1305`, `:6620-6640`, `:7414-7510`, `:7540`, `:9225-9296` — landmarks, Jungen post/entity, heir and retinue rigs, `jumpToLandmark`.
- `src/components/CombatArena3D.tsx:578-580`, `:1670-1674`, `:2349-2357`, `:2826-2834`, `:4362-4375`; `src/game/arenaFinisher.ts:252-369`; `src/game/arenaHumiliation.ts:23-95` — finisher camera hold, slow-mo, cues, props.
- `tests/e2e/jungen-shadow-proof.mjs:1-690` (esp. `:278`, `:352-405`, `:470-485`, `:608-640`); `src/game/jungeFairGame.test.ts:115-124`; `src/game/jungenEngine.test.ts:81-86`; `src/game/jungenCareer.test.ts:68-72`, `:287-291` — how the tests encode the current behaviour.
- Commands actually run: `./node_modules/.bin/tsx --test src/game/jungeFairGame.test.ts src/game/jungenEngine.test.ts src/game/jungenCareer.test.ts src/game/madchenTraining.test.ts src/game/madchenRampage.test.ts` → 5 files pass, 0 fail, 54 cases (14 + 10 + 11 + 7 + 12).
- A read-only `tsx` probe in `/tmp` (deleted after use) built the stock enrolled-male fixture from `src/game/jungeFairGame.test.ts:105-113` and printed the measured lines quoted under Findings.
- `node scripts/gamedev-wave.mjs --wave 117` — see Confidence for the result and what it does and does not validate.

## Findings

Severity: **P0** breaks the ladder or its integrity · **P1** the advertised loop or stage is unreachable / contradicting doctrine · **P2** real but recoverable, or test-truth. Repro commands are in Evidence inspected; `PROBE` lines are the probe's own output.

| ID | Sev | Finding |
| :--- | :--- | :--- |
| RT-01 | P0 | Junge · Elite via four no-cost, no-target clicks |
| RT-02 | P0 | The strike → rite bridge can never fire |
| RT-03 | P1 | Seizure seals no rite; a guard victim is a no-op |
| RT-04 | P1 | The darkness die is unlimited and free |
| RT-05 | P1 | Mädchen gates diverge; rampage bypasses training |
| RT-06 | P1 | Neither strike palette nor Junge rite is staged in the walked citadel |
| RT-07 | P2 | The stage is a second WebGL renderer (cost, unmeasured) |
| RT-08 | P2 | Normalisation keeps bypass states and drops the gang cap |
| RT-09 | P2 | Tests lock the defects in and miss the doctrine path |

### RT-01 — P0 — Junge · Elite is four no-cost clicks aimed at the boy himself
- **Evidence.** `src/App.tsx:3929-3944` calls `performJungenRite(campaign, heirId, kind)` without a proof; `src/game/jungenEngine.ts:324-337` fills `targetId`/`victimId`/`prisonerId`/`beastId`/`subjectId` with `heirId`; `src/components/JungenOperationsPanel.tsx:371-384` labels the button only `Seal the … rite · darkness +N`; `src/game/jungenBoardUi.ts:117-136` never discloses the substitution.
- **Impact / repro.** PROBE: `4 /4` rites ok, darkness `0 -> 65`, `zersetzung=heir_j` (the victim id is the heir). The E2E asserts the defect as correct: `z.targetId === JUNGE`, commented "the default Zersetzung target is the Junge himself" (`tests/e2e/jungen-shadow-proof.mjs:470-485`). Contradicts `doctrine/atlantis-jungen.md:118-129` (four verbs on real targets) and `:341-359` (splicing needs beast donor, subject, mutagen).
- **Fix.** Make proof mandatory and validate it against a real target (citizen, gang Junge, psychiatrist, prisoner, beast + subject + mutagen for splicing); delete every `|| heirId` fallback; expose each rite only through its verb; rewrite `tests/e2e/jungen-shadow-proof.mjs:470-485` to assert a real `targetId`.

### RT-02 — P0 — The strike → rite bridge can never fire
- **Evidence.** `src/game/jungeTargetOps.ts:466-472` refuses anyone not `isGraduatedJunge`; `src/game/jungenEngine.ts:303-305` refuses anyone graduated; therefore `src/game/jungeTargetOps.ts:555-562` (`if (sealed.ok) next = sealed.state`) is unreachable for every input.
- **Impact / repro.** PROBE: after normalising a legacy graduate (graduated, 0 rites; `src/game/saveSystem.ts:1689`), a Zersetzung on `agent_aurelia` succeeded, darkness `65 -> 75`, and `mindRites.zersetzung` was `undefined`. No unit test covers the block; the E2E Elite is seeded already graduated with four pre-sealed rites (`tests/e2e/jungen-shadow-proof.mjs:278`).
- **Fix.** Choose one order and enforce it: rites are earned before Elite, so a strike by an enrolled Junge must be able to complete the next rite (a seal helper that does not reject graduates, or drop the graduate precondition); add unit tests for both success and refusal.

### RT-03 — P1 — Seizure seals no rite, and a guard victim is a no-op
- **Evidence.** `src/game/jungenEngine.ts:563-639` writes a `'seizure'` operation and drops darkness but never calls `performJungenRite` or touches `mindRites`; `commitSeizureVictim` returns the state unchanged for the guard branch (`:552`) yet the op/chronicle is written (`:596-618`); threshold is `>=85` (`:566`) where doctrine says "above 85" (`doctrine/atlantis-jungen.md:76-85`); victim order is gang → agent → psychiatrist → guard (`:472-486`) vs doctrine's gang → citizen → guard → psychiatrist.
- **Impact / repro.** The only caller is `src/game/strategyEngine.ts:4833` (cycle advance), while the panel reads `the shadow is at the ledge: he seizes without leave` (`src/components/JungenOperationsPanel.tsx:346-349`). Darkness can sit at 100 for the rest of a cycle; a guard seizure produces a chronicle beat with no broken guard.
- **Fix.** Have the seizure perform the real rite against its victim and record `mindRites` provenance; give the guard branch an effect; fire the check after every darkness increase or correct the copy; align the boundary and the victim order.

### RT-04 — P1 — The darkness die is unlimited and free
- **Evidence.** `rollJungeDarkness` (`src/game/jungeTargetOps.ts:201-244`) accepts a roll per click for +6..12, using the counter only to move the seed; `src/components/SchoolStrikePanel.tsx:214-223` advertises `Darkness roll · +6–12` — "Any enrolled Junge may keep rolling within the cycle".
- **Impact / repro.** The E2E asserts a second roll in the same cycle is allowed and costs nothing (`tests/e2e/jungen-shadow-proof.mjs:352-405`). Five to eight clicks reach 100; then one cycle advance forces a seizure the player can farm. It is a gauge with no cost and no cap.
- **Fix.** One roll per cycle, or a priced roll (heat or denarii); add a refusal test; update the copy and the E2E.

### RT-05 — P1 — Mädchen gates diverge from doctrine and the rampage bypasses training
- **Evidence.** `src/game/madchenTraining.ts:98-111` graduates on any one discipline at level 4 plus four bloods, and its comment says the legacy `trainingCycles` is "deliberately ignored" (`:103-107`), while `doctrine/atlantis-maedchen.md:63` says "four drill cycles are complete and all four bloods are sealed". `runMadchenRampage` (`src/game/madchenRampage.ts:157-159`, `:167-184`) sets `graduated: true` and `completed: 4` for an enrolled daughter with bloodlust ≥90 and 3 bloods, whatever her drills; its comment (`:165-166`) confirms no purse is paid. A related looseness: `recordMadchenBloodRiteBout` raises `completed` to 3 on a slay without checking that rite 2 was already sealed (`src/game/madchenBloodRites.ts:308-321`).
- **Impact / repro.** Doctrine `:20` says the rampage ends with her "an Elite", `:63` says the mark needs four drill cycles: both cannot hold without a rule for the rampage. As written a daughter can be Elite with an empty discipline ledger and never pass `madchenTrainingGraduationReady`.
- **Fix.** Settle the policy in doctrine and code (the rampage is the fourth blood and still requires a completed discipline, or it is an explicit exception); then update the Dossier and add tests for both paths and for a skipped blood rung.

### RT-06 — P1 — Neither strike palette nor any Junge rite is staged in the walked citadel
- **Evidence.** `onMadchenStrike` (`src/App.tsx:3885-3903`) and `onJungeStrike` (`:3911-3928`) only toast and save; the rite handler (`:3929-3944`) sets no cinematic. Only `onExecuteMadchenExecution` (`:3836-3846`) and `onExecuteMadchenOperation` (`:3874-3884`) set `strikeCine`. `Zersetzung3D` is wired only to Polity's propaganda button (`src/components/PolityView.tsx:3291` → `src/App.tsx:3484-3487`), never to a Junge action. Both overlays are `fixed inset-0 z-[70]` (`src/components/MadchenStrikeCinematic3D.tsx:323`; `src/components/Zersetzung3D.tsx:344`) with their own scene and camera (`:95-100`; `:49-55`).
- **Evidence (world side).** `src/components/ImperiumWorld3DView.tsx:464-500` holds landmark presets only, and `jumpToLandmark` (`:9225-9296`) is an instant snap: no focus-an-actor, tween or camera-return API; no Jungen landmark. The Jungen presence is a static post (`:6620-6640`) and a dossier entity (`:1187-1198`).
- **Impact / repro.** Every claimed "stage" for the two strike palettes and the four Junge rites is absent from the walkable viewport: click any `SchoolStrikePanel` strike or any Junge rite and no 3D state is set (`src/App.tsx:3885-3944`).
- **Fix.** Add a world-stage controller in `ImperiumWorld3DView` (resolve target to a rig/pose, take the camera with a tween, restore walk state and camera) and have the four App handlers open it; reuse the arena finisher timing and cues instead of another scene (reuse map below).

### RT-07 — P2 — The second-stage cost is a second WebGL context (unmeasured)
- **Evidence.** `src/components/Zersetzung3D.tsx:57` constructs `new THREE.WebGLRenderer` on every mount; the strike overlay keeps a module-shared renderer (`src/components/MadchenStrikeCinematic3D.tsx:24-31`); each builds its own scene, camera and fog (`:95-100`; `src/components/Zersetzung3D.tsx:49-55`), a 1024 shadow map (`:65`), 300 dust motes (`:67`), shadow-casting articulated rigs (`src/components/MadchenStrikeCinematic3D.tsx:143`, `:165`, `:181`) and a continuous rAF loop (`:281-283`; `src/components/Zersetzung3D.tsx:232`).
- **Impact / repro.** Mounting a stage churns GPU resources beside the live world canvas and covers it, so the city and the player's position are lost; no camera snapshot is kept to return to. No frame-time or draw-call measurement exists this wave (`Unverified`).
- **Fix.** Stage inside the world's own scene/renderer/lights/clock; build extra rigs only for the beat; add a frame-time budget check and a restore-after-stage test.

### RT-08 — P2 — Normalisation keeps bypass states and drops the gang cap
- **Evidence.** `src/game/saveSystem.ts:1689` grants Elite to a save with `trainingCycles >= 4` and `graduated: true` even with zero rites (asserted at `src/game/jungenCareer.test.ts:68-72`, `:287-291`); rite entries are kept on provenance without checking order or that `sealed` is true (`:1595-1724`); the gang is filtered to enrolled Jungen but never clamped to `JUNGEN_MAX_GANG = 4` (`:1660`, `:1744-1755` vs `src/game/jungenEngine.ts:47`, `:663`).
- **Impact / repro.** An edited or older save yields an Elite with no rite history (and feeds RT-02), a hand-written gang of six survives, and an out-of-order ledger renders as progress.
- **Fix.** Migrate or drop legacy graduates explicitly; clamp the gang; enforce order and consistency in normalisation; add save round-trip tests for each.

### RT-09 — P2 — Tests lock the defects in and miss the doctrine path
- **Evidence.** The five targeted suites pass (54 cases: 14 + 10 + 11 + 7 + 12), and the seed fixtures apply all four rites with empty proof (`src/game/jungeFairGame.test.ts:115-124`; `src/game/jungenEngine.test.ts:81-86`). The E2E asserts self-target (`tests/e2e/jungen-shadow-proof.mjs:470-485`) and repeat free rolls (`:352-405`), seeds an already-Elite with pre-sealed rites (`:278`), and checks the reload of cycle, darkness, rites and strike ledger (`:608-640`).
- **Impact / repro.** No test asserts that a landed strike seals a rite, that a seizure seals one, that a guard seizure changes something, that a zero-discipline rampage is refused, or that any strike/rite opens a 3D stage. Green here means the deviations are specified, not that the doctrine path works.
- **Fix.** Add the falsifying tests named in RT-01..06 before changing code, and make the E2E earn Elite from enrolled through rites, drills and a real target.

### Reuse map for the world stage (what already exists)
- **Actors with positions.** Heirs are rigged, pickable world actors (`src/components/ImperiumWorld3DView.tsx:7490-7505`, pickable id `entity_heir_${heir.id}` at `:7505`) with a computed courtyard pose (`:1302-1305`); the first seven `autonomousAgents` walk as the retinue (`:7414`, slots at `:7589-7605`); pets exist as hounds (`:7540`).
- **Camera.** `LANDMARK_CAMERAS` (`:464-500`) + `jumpToLandmark` (`:9225-9296`) give instant framing and a `renderOnce`; `heroPosRef` is the walk position driving the sovereign rig (`:7672-7716`). Nothing today snapshots or restores the free camera.
- **Arena finisher.** `FINISHER_HOLD_MS = 1200` (`src/components/CombatArena3D.tsx:578`), `FINISHER_SLOWMO = 0.4` (`:580`), camera push-in deadline (`:1670-1674`, `:2349-2357`), slow-mo dt scaling (`:2834`), style resolution and contact cues (`:4362-4375`; `src/game/arenaFinisher.ts:252-369`), humiliation props (`src/game/arenaHumiliation.ts:23-95`).
- **Unresolved for that map.** Which `jungeTargetList` ids (consort, psychiatrist, arbitrary citizen, non-dog beast) have a world rig at all: only heirs, up to seven agents and one hound are visible in the read lines. `Unverified` without a runtime check.

### Test matrix: asserted today vs required after the fix

| Scenario | Asserted today | Required |
| :--- | :--- | :--- |
| Empty-proof rite accepted | yes — `src/game/jungenEngine.test.ts:81-86` | refused |
| Self target stored as the rite victim | yes — `tests/e2e/jungen-shadow-proof.mjs:470-485` | real target only |
| Landed strike seals its rite | no — unreachable (`src/game/jungeTargetOps.ts:555-562`) | unit + E2E |
| Seizure seals a rite / guard changes | no | unit at 85 and 86 |
| Repeat darkness roll free | yes — `tests/e2e/jungen-shadow-proof.mjs:352-405` | one roll per cycle or priced |
| Rampage with zero disciplines | graduates (`src/game/madchenRampage.test.ts:114-121`, she has `trainingCycles: 4` but no discipline check) | policy test |
| Legacy graduate with no rites kept | yes — `src/game/jungenCareer.test.ts:287-291` | migrated / refused |
| Gang of six normalised | not asserted | clamped to 4 |
| Strike or Junge rite opens a world stage | not asserted (E2E only seeds a pre-made Elite) | world-focus + camera-return E2E |

### Secondary observations
- **Stale comment.** `src/game/jungenEngine.ts:250-255` still says the four training cycles are the gate and the mind rites "will be required" later; the code at `:146-151` already requires them.
- **Guarded design intent.** `src/game/jungenEngine.ts:642-667` caps the gang at `JUNGEN_MAX_GANG` on the add path (`:645-683`); only normalisation forgets it (RT-08).
- **First blood fallback.** `src/game/madchenBloodRites.ts:64-71` substitutes a synthetic male orphan when the house has no male Unterkind; that is doctrine-consistent (`doctrine/atlantis-maedchen.md:24`) and worth keeping.
### What is genuinely solid (keep)
- **Mission-board and ledger persistence is real and tested.** `src/game/saveSystem.ts:1482-1585` normalises offers, resolutions and perks, and the E2E's Quick Resume round-trip checks cycle, darkness, rites, strike heat and the last operation (`tests/e2e/jungen-shadow-proof.mjs:608-640`).
- **Strike rolls are deterministic and priced.** `src/game/jungeTargetOps.ts:490-502` charges the purse, gates one strike per target per cycle (`:482-489`) and seeds the coin; the E2E's plan finds the same coin with `hashUnit` (`tests/e2e/jungen-shadow-proof.mjs:523-533`).
- **Mädchen severity ladder matches doctrine.** `src/game/madchenStrikeCine.ts:37`, `:47-54` produce miss / blood / wound / dismember / decapitate at the same thresholds as `doctrine/atlantis-maedchen.md:64`; `src/game/madchenStrikeCine.ts:67` keys scenes by killer, victim, outcome, severity and bloodlust so a settled outcome cannot replay stale art.
- **Training and treatment remain gated.** `src/game/jungenEngine.ts:234-248` drills one step per cycle only while enrolled, and `treatJungeDarkness` (`:405-464`) holds the once-per-cycle, four-session psychiatrist rules.

### Doctrine promise → reality (at a glance)

| Doctrine says | 117 code does |
| :--- | :--- |
| Four mind rites are real verbs on real targets (`doctrine/atlantis-jungen.md:118-129`) | Four free clicks, target = the Junge (`src/game/jungenEngine.ts:325-336`) |
| A landed strike seals its rite (Wave 116 claim) | Auto-seal block unreachable (`src/game/jungeTargetOps.ts:555-562` + `src/game/jungenEngine.ts:303-305`) |
| Darkness above 85 seizes and executes one dark rite (`doctrine/atlantis-jungen.md:76-85`) | fires at `>=85` only on cycle advance, seals no rite, guard victim untouched (`src/game/jungenEngine.ts:552`, `:566`) |
| The Mädchen needs four drill cycles and four bloods (`doctrine/atlantis-maedchen.md:63`) | one discipline level 4, or a rampage with none (`src/game/madchenTraining.ts:98-111`; `src/game/madchenRampage.ts:167-184`) |
| Every execution is a short stage in the citadel's night (`doctrine/atlantis-maedchen.md:61-67`) | separate fullscreen scene, only for execution and covert operation (`src/App.tsx:3836-3884`), never for the strike palette or the Junge |

### Reproductions (probe output, verbatim)
- `PROBE1 no-proof rites ok 4 /4 darkness 0 -> 65 ids ["zersetzung=heir_j","torture=undefined","interrogation=undefined","splicing=undefined"]` — all four accepted with `{}` proof; `zersetzung`'s target is the heir.
- `PROBE1 ready after rites+0 drills false graduated false` then after four `stepJungenTraining` calls: `after 4 drills graduated true trainingCycles 4 dinarii 30` — the free price of Junge · Elite is four clicks and four cycle advances.
- `PROBE2 pre-grad strike false Octavius Vex has not yet earned the Junge · Elite rank — the direct strike is a graduate's work.`
- `PROBE4 legacy graduate after normalize true sealed []` → first Zersetzung on `agent_aurelia` succeeded (attempt 1), darkness 75, `no zersetzung entry`.
- To reproduce a silent bug in a fresh shell: no UI is required for RT-01/RT-02; only `src/App.tsx:3932` passing no proof matters. For RT-06, click a Mädchen strike in `SchoolStrikePanel` or any Junge strike and observe that no `strikeCine`/`zersetzung3D` state is set (`src/App.tsx:3885-3928`).

## Wave-2 task

### W2-RT-117-01 — Earn the shadow on a real target, then stage it in the walked citadel

- **Goal.** Make each Junge and Mädchen rung cost and name a real target, make seizure and a landed strike actually move the rite ledger, and play the staged moment inside `ImperiumWorld3DView`'s own scene and camera instead of a second fullscreen renderer.
- **Scope.** (a) `src/game/jungenEngine.ts:291-369` — delete the `heirId` fallbacks and validate proof against a world-target resolver (citizen, gang Junge, psychiatrist, prisoner, beast + subject + mutagen); `src/game/jungeTargetOps.ts:455-589` — make the strike seal its rite without being blocked by `:303-305`; (b) `src/game/jungenEngine.ts:563-639` — a seizure executes the real rite, gives the guard branch an effect, fires after every darkness change and uses one threshold consistently; (c) `src/game/jungeTargetOps.ts:201-244` — one priced roll per cycle, or the rule the doctrine chooses; (d) `src/game/madchenTraining.ts:98-111` + `src/game/madchenRampage.ts:149-189` — one policy for the rampage and the drill gate, agreed in `doctrine/atlantis-maedchen.md:20`, `:63`; (e) `src/components/ImperiumWorld3DView.tsx` — a `stageFocus` API that resolves the target to its existing rig (`:7490-7505`, `:7414`, `:7540`), tweens the camera and restores walk state; App handlers at `src/App.tsx:3885-3944` open it, reusing `src/game/arenaFinisher.ts:252-369` and `src/game/arenaHumiliation.ts:23-95`; both current overlays stop constructing renderers.
- **Acceptance.** Unit tests: a rite with `{}` proof is refused; a real target is stored; a landed strike by an enrolled graduate-to-be seals its rite; a seizure at 86 seals a rite and at 85 does not; a guard seizure changes the guard; a rampage with zero discipline is refused or explicitly allowed per the chosen doctrine line; a gang of six normalises to four; `saveSystem.ts:1689` no longer mints Elite. E2E: earn Elite from the enrolled state through a real target and drills, stage one strike and one Junge rite in the world viewport and return to the walk with the camera restored. `node scripts/gamedev-wave.mjs --wave 118` must pass with a live-frame budget note.

## Confidence

- **High** for RT-01 to RT-06 and RT-08: each is read from the cited lines and the two P0s plus the legacy-graduate probe were executed; probe outputs are quoted verbatim above. The 54 passing cases were run this session.
- **Medium** for RT-07: the second renderer, scene, shadow map and rAF loop are visible in code (`src/components/Zersetzung3D.tsx:57-70`; `src/components/MadchenStrikeCinematic3D.tsx:24-31`, `:281-283`), but frame cost and GPU memory were not measured — `Unverified` until a frame-time probe exists.
- **Medium** for RT-09's claim that no test covers a path: coverage was judged by reading the named suites and the E2E, not by an instrumented coverage run.
- **Gate note.** `node scripts/gamedev-wave.mjs --wave 117` was run after this report was final: `ok 01-redteam-and-testing.md (157 lines)`; `unit: PASS · files=283 tests=283 pass=283 fail=0`; `parity: PASS · files=283 raw=28657/28657 lexical=28657/28657 nameChecks=2962`. The wave gate as a whole still reports `FAIL · reports: 11 checked · missing: 5 · issues: 6`: seats 02, 03, 11, 14 and 16 had not landed yet and `06-art-director.md` lacked the `Unverified` word at that moment. Those are other seats' files; this seat wrote only this report.

Only file written is this report. No app/tests/git changes.
