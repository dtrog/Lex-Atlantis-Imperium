# Programmer Review

## Verdict

Conditional pass — **B**, no P0/P1 defects. The engine layer is the story of this wave:
`jungenEngine.ts` (1,440 lines), `propagandaEngine.ts` (731), `saveSystem.ts` (2,532) and the
Imperator trio (`imperatorCull.ts` 484, `imperatorReplenish.ts` 375, `imperiumPopulation.ts` 247)
have all grown since Wave 201 and none of them introduced input, perf or disposal debt of
consequence. They stay pure: every function returns a new `CampaignState` by spread, none hold
timers, listeners or WebGL resources, so engine-level disposal is structurally a non-issue.
Fresh checks are green — `tsc --noEmit` exits 0, and `imperiumPopulation` + `zersetzungLedger169`
pass 12/12 cases.

The remaining technical debt is unchanged and concentrated in exactly one place:
`ImperiumWorld3DView.tsx` is still an 11,381-line component that owns the raycast input, the
`requestAnimationFrame` loop, the pickable registry and the full dispose teardown in one body,
with the pickable array fully re-assigned at 11 sites. That is the one refactor that would pay
for itself — extracting the 3D runtime lifecycle into a plain-TS module — because every 3D wave
(200 staging, 203 population, 204–205 bond-break display) has edited this same file, and the
engines now feed a display layer whose lifecycle is not separable from its scene graph.

## Evidence inspected

Executed this review (current tree, HEAD `58bfaa8`):
- `./node_modules/.bin/tsc --noEmit` → EXIT 0 (strict typecheck green).
- `./node_modules/.bin/tsx --test src/game/imperiumPopulation.test.ts src/game/zersetzungLedger169.test.ts`
  → `✔ 6 cases` + `✔ 6 cases`, `pass 2 / fail 0`.
- `grep -cE 'pickableObjects\s*=|pickableObjects\.push' src/components/ImperiumWorld3DView.tsx` → 11.
- `grep -rn 'dispose()' src/components/ | wc -l` → 228 dispose call sites.
- `git log --oneline -3` → `58bfaa8` "guard against doc-parity tests and doctrine dev-bloat";
  `86c88a8` "permanently remove doc-parity test machinery"; `cc20efb` (Wave 200 doctrine restore).

Input / raycast / perf reads (`ImperiumWorld3DView.tsx`, 11,381 lines):
- `:8556` `const raycaster = new THREE.Raycaster()`; `:8600`/`:8632`
  `raycaster.intersectObjects(runtime.pickableObjects, true)`; `:8654`
  `renderer.domElement.addEventListener('pointerdown', onPointerDown)`. One raycaster, one pointer
  listener, recursive intersection — clean, not a sprawl of handlers.
- `:9050` `rafId = window.requestAnimationFrame(animate)`; `:9767` `cancelAnimationFrame(rafId)`.
- `pickableObjects` re-assigned at `:3599,3704,4267,5261,5963,6025,6552,6980,7069,7150`, then
  `:8358` `runtime.pickableObjects = [...runtime.staticPickables, ...pickables]` — eleven full
  rebuilds, no incremental add/remove API.

Disposal reads (thorough but scattered):
- `:9767` cancelAnimationFrame; `:9769` removeEventListener('pointerdown'); `:9782-9793` dispose
  controls, rig, `vfxManager`, `worldDust`, `livingAtmosphere`, `highResCast`, `inkBudget`;
  `:9861` `renderer.dispose()`. Full unmount teardown exists — the leak-risk is that there is no
  single teardown owner, so a subsystem added without its matching `dispose()` leaks silently.
- `:2558` comment "RT88-05: the unmount cleanup ran before this late parse finished" — a prior
  disposal-ordering bug, since fixed.

Engine reads (pure, immutable, no resource ownership):
- `jungenEngine.ts:59` `JUNGEN_SHADOW_SEIZURE_THRESHOLD = 85`; `:86`
  `JUNGEN_SEIZURE_BOND_AFFINITY_PENALTY = 40`; `:1155` `isInvestedCitizen`; `:1169`
  `pickJungenSeizureVictim` (gang brother → invested bond → any citizen → psychiatrist → guard);
  `:1225` `commitSeizureVictim` (Wave 204: an invested bond survives on the roll with affinity −40
  and `bondStatus` downgraded via `computeBondStatus`; a stranger is still broken and taken);
  `:1297` `checkJungenShadowSeizure` — deterministic drop 25–50, returns the campaign by reference
  when no Junge is at the ceiling (idempotent).
- `propagandaEngine.ts:119` `ZERSETZUNG_TECHNIQUES` = 11 techniques; `:166` `ZERSETZUNG_TARGET_CYCLE_CAP = 2`;
  `:172` `zersetzungOfficeStrikesThisCycle` reads the shared ledger; `:204-214` pre-click readout
  "Strikes this cycle: X/2 …"; `:235` `ZERSETZUNG_LEDGER_VISIBLE = 8`; `:26` `ZERSETZUNG_LOG_LIMIT = 40`;
  `:669` `[record, ...(campaign.zersetzungRecords ?? [])].slice(0, ZERSETZUNG_LOG_LIMIT)` — bounded.
- `imperatorCull.ts:44-46` `IMPERATOR_CULL_WAVE_MIN = 5`, `IMPERATOR_CULL_SURVIVORS = 3`;
  `:149` `planImperatorCull`, `:342` early return when `length <= IMPERATOR_CULL_SURVIVORS`.
- `saveSystem.ts:105` `SAVE_SCHEMA_VERSION = 3`; `:422` "One normalizer per `CampaignState` field";
  `:1868` `normalizeCampaign`. New fields covered: `:749-753` `bondStatus`/`lastInteraction`,
  `:960` `zersetzungRecords`, `:962` `asylumInmates`, `:998` `jungenCycleLedger`, `:1152`
  `normalizeJungenRecord`, `:1318` `normalizeImperatorCull`.
- `package.json:16-17` `"lint": "tsc --noEmit"`, `"test": "tsx --test src/game/*.test.ts"` — the
  `test:parity` script is gone (Wave 202 permanent removal), so the 316 colocated suites now run
  with no cross-cutting census gate.

Backlog reconciliation (wave-201 → wave-206):
- `W2-PROG-201-01` (restore doc-parity) — superseded, not re-filed: `86c88a8`/`58bfaa8` removed the
  doc-parity + test-parity machinery permanently; `package.json` no longer carries `test:parity`.
- `W2-PSY-201-01` (seizure breaks the most-invested bond) — implemented, verified:
  `jungenEngine.ts:1155` `isInvestedCitizen` (Sworn Partner or affinity ≥ 50 or consort) and
  `:1225` `commitSeizureVictim` keep the invested victim on the roll with affinity −40 and a
  downgraded `bondStatus`.
- `W2-ZER-201-02` (per-cycle cap pre-click readout) — implemented, verified:
  `propagandaEngine.ts:204-214` prints "Strikes this cycle: X/2 — …" before the click.
- `W2-PROG-201-02` (split the monolith) — still open; this report's W2-PROG-206-01 is its sharper
  successor.

Additional engine detail:
- `jungenEngine.ts:1297-1380` — a seizure seals the next unsealed rite only when it is Zersetzung
  or torture and only while the victim is still on the books; the rite proof gate is reused, never
  a free seal.
- `propagandaEngine.ts:353` `dedupeInmateRecords` reconciles corrupt/legacy saves so fresh strikes
  never mint duplicates.
- `saveSystem.ts:159-163` `deepClone` via `JSON.parse(JSON.stringify(value))`; `:107`
  `MIN_SUPPORTED_SAVE_VERSION = 1` — the migration registry repairs saves older than the build.
- `imperiumPopulation.ts` is UI-agnostic (its test proves counts without WebGL):
  `IMPERIUM_AUTHORITY_IDS` (imperator, council_law, council_ethics, council_integrity) map to four
  pickable `entity_authority_*` ids; Markus Vellus is the one id the world refuses to pick.
- `server.ts` remains the single 2,867-line Express file (one-file convention, unchanged this wave).

## Findings

| ID | Sev | Evidence | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| F-01 | P2 | `ImperiumWorld3DView.tsx:8556,8654,9050,9767-9861`; 11,381 lines | The primary 3D surface still owns raycast input, the rAF loop, the pickable registry and the dispose teardown in a single React component. Wave 200/203/204/205 all edited this one file; every change risks the lifecycle. No correctness bug today — it is a merge/ownership hazard that compounds each wave. | Extract a plain-TS `world3d/` runtime module (input + pickable registry + rAF + one `dispose()`) so the lifecycle is separable from the scene graph. This is the one refactor that pays for itself (W2-PROG-201-02 sharpened). |
| F-02 | P2 | `pickableObjects` re-assigned at `:3599,3704,4267,5261,5963,6025,6552,6980,7069,7150,8358` | Eleven full array rebuilds instead of an add/remove registry. Each phase re-allocates the raycast target list and the recursive `intersectObjects(…, true)` at `:8600,8632` re-traverses the rebuilt array. Small-N today, but the pickable set is exactly what the growing population/civic engines change. | Replace array re-assignment with a pickable registry (`addPickable`/`removePickable`) backed by a stable array the raycaster reads once per frame. |
| F-03 | P2 | `grep -rn 'dispose()' src/components/` → 228 sites; teardown `:9767-9861` | Disposal is correct but has no single owner: 228 scattered calls across the 3D layer. A subsystem added without its matching `dispose()` leaks GPU memory silently; the only guard is discipline. Repro is a code-review question, not a runtime one. | Fold the per-subsystem `dispose()` calls into the runtime module's single teardown path (same refactor as F-01), so disposal is provable in one place. |

**What is already strong.** The engines are pure and immutable — no timers, listeners or GPU
resources, so engine disposal is a non-issue. The shadow-seizure bond break (Wave 204–205) is
deterministic and idempotent: `checkJungenShadowSeizure` (`jungenEngine.ts:1297`) returns by
reference when no Junge sits at the ceiling, and the victim order at `:1169` prefers a gang
brother, then the most-invested bond (consort / sworn / 50+), never a stranger first. Zersetzung
is bounded and double-count-proof: the 2-strike cap and the 8-visible-record ledger both read the
one shared `zersetzungRecords` ledger (`propagandaEngine.ts:172,235`). The save normalizer is a
compile-enforced contract (`saveSystem.ts:422-435`): adding a `CampaignState` field without its
repair is a type error, and every Wave 204–206 field (bondStatus, lastInteraction, asylumInmates,
zersetzungRecords, imperatorCull) is covered. Input is one raycast on pointerdown; software-GL
pixel-ratio downgrade persists. The Imperator cull holds a 3-survivor floor (`imperatorCull.ts:46`).
The seizure darkness drop is deterministic (25–50, `jungenEngine.ts:83-84`), so the same save
re-seizes identically — no RNG flake in the unit suite.

## Doctrine re-evaluation

The full canon lives in `doctrine/theory-codex/`, not just the 16 `doctrine/*.md` files. My original
evidence was incomplete on that point; this section closes it and re-checks the findings.

- **§0.0 Lex Propagationis et Integri Codicis** (`doctrine/theory-codex/doctrine-prompt.md:7-12`):
  *Principium* "Accepta una, accepta omnia." — "By accepting any single law or portion of Lex
  Atlantis, all entities accept the entire codified body." The codex is atomic and the single
  source of truth: doctrine is never a dev spec, and a dev spec is never doctrine (the canon
  behind CLAUDE.md's FORBIDDEN clause).
- **§0.10 Lex Cloacae Immunitatis** (`doctrine-prompt.md:77-81`): *Principium* "Non omnia quae
  scimus, legamus." — doctrines "marked as research-affecting or contaminating shall be
  segregated from the Imperium Atlantis' canonical execution environment."
- **The shadow canon maps 1:1 to the engines I reviewed.** `§2.10 Concilium Umbrae` (`:285-289`,
  "Umbra custodit quod lux non videt") → the shadow-seizure containment; `§13.6 Manus Velium`
  (`:891-896`) + `§A.10 Aerarium Umbrarum` (`:1203-1208`, "Pecunia non olet, praesertim in umbris")
  → the eleven Zersetzung techniques and the covert treasury; `Codex Occultus – Volumen Umbrae`
  (`:1640-1648`, "To speak of its contents to the uninitiated is an act of ultimate treason") →
  the hidden seizure/asylum ledger; `expandedDoctrineLore.ts:132` names Elara Vance, Prima
  Speculatrix of the Commissio Securitatis Civitatis, with the Petitio Atra Black Requisition.
- **Verdict and severities are unchanged.** Re-reading F-01 against §0.0/§0.10 does not turn the
  monolith into a correctness defect — it stays P2. But the fix gains a canonical constraint:
  the runtime extraction is a `docs/` (developer) concern and must never touch `doctrine/*.md`,
  and per §0.10 the shadow-display path inside the 11,381-line monolith should stay segregated
  from the public canonical execution rather than intermixed. The bounded Zersetzung ledger I
  praised (8 visible, 40 cap, `propagandaEngine.ts:26,235`) is exactly §0.10's segregation in code.
  The one refactor (W2-PROG-206-01) is therefore also a canonical separation, not just a cleanup.

## Wave-2 task

### W2-PROG-206-01 — Extract the 3D runtime lifecycle from ImperiumWorld3DView.tsx

- **Goal:** Pull input/raycast, the pickable registry, the rAF loop and the dispose teardown out
  of the 11,381-line component into one plain-TS module (e.g. `src/components/world3d/imperiumWorldRuntime.ts`),
  so the lifecycle is separable from the scene graph and the eleven pickable rebuilds collapse to
  registry add/remove calls. Builds on Wave 201's open `W2-PROG-201-02`; does not touch the engines.
- **Files:** new `src/components/world3d/imperiumWorldRuntime.ts`; `ImperiumWorld3DView.tsx`
  (replace `:8556-8656` input, `:9050-9060` loop, `:9767-9861` teardown, and the 11 `pickableObjects`
  assignments with registry calls); optional `src/game/`-free unit test `imperiumWorldRuntime.test.ts`
  proving the registry without WebGL.
- **Acceptance:** `npm run lint` exit 0; `npm test` green (316 files, no regressions); the 11
  `pickableObjects =` sites are gone from `ImperiumWorld3DView.tsx`; teardown runs through one
  `runtime.dispose()`; `node scripts/world-population-proof.mjs` still passes; `git diff --check` exit 0.
- **Out of scope:** engine changes, the shadow-seizure / Zersetzung / Imperator logic, WebGL shader
  work, and any doctrine text.
- **Runner-up (optional):** W2-PROG-206-02 — split `saveSystem.ts` (2,532 lines) into a
  per-domain normalizer table keyed by field, preserving the compile-enforced contract at
  `saveSystem.ts:422-435` while shrinking the single file.

## Confidence

- **High** for the engine-layer facts: I read the four engines and `saveSystem.ts`, ran a fresh
  `tsc --noEmit` (0) and two focused test files (12/12), and the grep counts (11 pickable rebuilds,
  228 dispose sites) are executed measurements.
- **Medium** for perf: no frame-time, draw-call or memory measurement was taken; the recursive
  raycast and array-rebuild cost is reasoned from code, not profiled.
- **Unverified:** no browser/E2E run, no `npm run build`, no full `npm test` fleet, no GPU leak
  check (the 228 dispose calls are grep-verified, not leak-profiled), no `read_image`/GLB visual
  inspection. The Wave 204–205 bond-break and Wave 203 population figures are verified in code,
  not re-run in a browser.
- Only file written is this report. No app/tests/git changes.