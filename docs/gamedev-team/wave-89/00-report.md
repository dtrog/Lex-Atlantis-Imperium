# Team Wave 89 — "The Skyline Answers"

**Lead close-out report.** Seven deferred Wave-87 tasks, run as a single review→implement→validate
cycle by seven specialist owners plus a read-only red-team pass. All engine work is pure TypeScript
with colocated `node:test` suites; the one asset (the skyline facade) goes Blender/GIMP → texture →
`ImperiumWorld3DView` with a measured pixel gate.

## One-paragraph read

Wave 87's 18-seat review accepted a ten-task queue; Wave 88 shipped it. Seven more accepted tasks that
did not make the Wave-88 cut are now done. The eight skyline towers finally wear a real gothic facade
(one generated 768×1536 sheet, GIMP-graded, canvas-aligned gate **PASS**: near-black 81,504 → 13,239,
bright 1,328 → 8,505, six-box mean luma 31.5 → 54.2, draw calls +0). The War Table domestic block now
loops all eight `PROPAGANDA_TECHNIQUES` and each craft writes a belief vector that `computePublicMood`
honours — White keeps trust, Black trades trust for fear — with the E2E re-shot against the effects
table instead of hardcoded numbers. The fiscus bridge is priced by the denarius (`2 + √amount/4` ethics,
`⌊amount/500⌋` dominance, so 100×1 DA is not a spam exploit). A `disenfranchised` rival refuses the
knife; a dead rival cannot be whispered at. The asylum ward carries the *whole* heir through
(`heirSnapshot`) instead of rebuilding a blank. `npm run asset:check` machine-checks Blender→GIMP→
image-gen provenance (12 manifests · 67 artifacts · 0 mismatches), `scripts/gamedev-wave.mjs` requires
the 19th seat for wave 87+, and the server default host is `127.0.0.1`. A bonus seventh player-kind,
**Ascetic Observances**, closes the player-kinds loop (three vows → `Ascetic` title → 25 DA once).
Lint clean; `npm test` **2,505 / 2,505**; build clean; `propaganda-mood.mjs` and `city-story-truth.mjs`
green.

## Scoreboard

| # | Task | Owner | Verdict |
| :-- | :-- | :-- | :-- |
| 1 | W2-SKYLINE-01 — skyline facade | skyline-forge | **done** (pixel gate PASS) |
| 2 | W2-PROP-02 — 8 domestic crafts + belief | propaganda-craft | **done** |
| 3 | W2-CRIME-ECON-87 — fiscus bridge | crime-econ | **done** |
| 4 | W2-ZERSETZUNG-02 — dead-rival guard | zersetzung-guard | **done** |
| 5 | W2-PSYCH-87-01 — heir through the ward | psych-ward | **done** |
| 6 | W2-FORGE-PROVENANCE-01 + W2-AI-LOOPBACK-01 | forge-provenance | **done** |
| 7 | W2-PK-01 — Ascetic Observances | pk-ascetic | **done** |
| — | read-only red-team | redteam-89 | *pending* |

## 1 · W2-SKYLINE-01 — the skyline finally answers (skyline-forge)

The eight skyline towers shared one near-black box material with no windows. A gothic facade sheet was
generated (google-sub, gemini-3.1-flash-image, 768×1376 9:16), the best of three candidates was graded
by a GIMP 3.2.8 batch script (`scripts/gimp/skyline_facade_atlas.py`: crop 740×1372 → LOHALO
768×1536 → value curve → JPEG q0.86 4:4:4) to `public/textures/skyline_gothic_facade.jpg`
(342,208 B, sha256 `de1c6933…9dc6977`), and wired in `src/components/world3d/worldTexturesWave87.ts`
+ `src/components/ImperiumWorld3DView.tsx` (map + emissiveMap, emissiveIntensity 0.5, roughness 0.95,
metalness 0.08, cast `MeshStandardMaterial`, WAVE87 attr cleanup, disposed via `wave6Textures`).

- **Pixel gate (canvas-aligned):** near-black 81,504 → **13,239** (≤ 40,000); bright >120 1,328 →
  **8,505** (≥ 4,000); six-box mean luma 31.5 → **54.2** (≥ 42); whole-canvas mean 43.34 → **47.67**
  (≤ 51.6). Draw calls 2492 → 2492 (+0); textures 1512 → 1513; triangles/geometries unchanged.
- **Coordinate-drift caveat (honest):** Wave 88 moved the 3D canvas to bbox 1147×720 at (261,204); the
  report's literal crop (262,484)–(1419,1189) now sits ~280 px below the towers and fails on *both*
  before and after (facade outside the boxes). The gate above is the canvas-aligned re-read of the same
  six relative boxes. No assertion was weakened and the E2E was not shifted; a follow-up should pin the
  gate crop to the live canvas bbox so the literal coordinates cannot drift again.
- **Verification:** `src/game/skylineFacade.test.ts` 3 pass; `city-story-truth.mjs` exit 0 (three added
  lines: waitFor `loaded=1`, assert loaded, assert fallback null; `EXPECTED_PICKABLES` 44 unchanged);
  build + lint clean.
- **Unverified:** software-WebGL (SwiftShader) path and close-up cameras were not sampled.

## 2 · W2-PROP-02 — eight crafts, one belief vector (propaganda-craft)

The War Table's domestic block showed a single White button (the Wave-80 eight-tier menu was
server-only). It now loops all eight `PROPAGANDA_TECHNIQUES` (`propaganda-domestic-<id>`; White keeps
its legacy `propaganda-domestic-white` id) with per-craft costs/disabled titles, and each craft writes a
belief vector accumulated on `state.propagandaBelief` (clamped −100..100) and appended to its receipt:

| craft | trust | fear | resentment |
| :-- | --: | --: | --: |
| white | +3 | 0 | −1 |
| gray | +1 | +1 | 0 |
| rumor | 0 | +2 | +1 |
| subversion | −1 | +1 | +2 |
| black | −4 | +5 | +1 |
| deepfake | −3 | +4 | +2 |
| active_measures | −2 | +3 | +3 |
| memetic | −4 | +6 | +2 |

`computePublicMood` adds the belief vector, so a White→Black→foreign-White run moves trust 41 → 39,
fear 28 → 36, resentment 41 → 42 and State Control 10 → 12 → 18. Legacy saves (no `propagandaBelief`)
normalise to `{trust:0, fear:0, resentment:0}` and behave identically to before.

- **Verification:** propagandaEngine/npcSentiment/cityChronicle 34 pass; wider (propagandaFeedback,
  saveSystem, docs/docParity, doctrineFidelity) 263 pass; lint + build clean; `propaganda-mood.mjs`
  rewritten to read the effects table via `tsx -e` (no `+3`/`+4`/`60 DA` literals; asserts 24 visible
  buttons = 8 nation + 8 domestic + 8 rival, and the 20 DA save's disabled titles), exit 0 twice.
- **Followed-up by lead:** three stale docs the craft flagged (`civic-art-direction.md:433-435`,
  `civic-life-and-quarter.md:542`, `DOCUMENTATION.md:55`) were corrected to the new numbers.

## 3 · W2-CRIME-ECON-87 — the fiscus bridge is priced (crime-econ)

`transferToPersonal` / `transferToImperial` were flat (ethics −3, dominance +1 for any amount). They now
scale with the amount: ethics `clamp(round(2 + sqrt(amount)/4), 4, 100)` (1 DA → 4, 500 → 8, 5000 → 20)
and dominance `clamp(floor(amount/500), 0, 100)` (500 → 1, 5000 → 10). The `floor` is deliberate: 100
separate 1 DA transfers produce `⌊100/500⌋ = 0` dominance, so there is no micro-transfer exploit. The
`docs/gameplay-complete-guide.md` gained the embezzle bullet it had been missing.

- **Verification:** `financeEngine.test.ts` +2 (scaling + refusal); 30 tests pass; lint clean;
  docParityRegistry 164 pass. Committed externally as `02583c5`.

## 4 · W2-ZERSETZUNG-02 — the dead refuse the knife (zersetzung-guard)

`applyZersetzung` now returns `{ ok: false, message: 'A disenfranchised rival cannot be targeted.' }`
*before* any DA/Shadow/ledger write; `whisperOffer` returns `{ offer: null, status: 'no_rival' }` for a
dead rival (and `findRival` with an omitted id picks the first active rival); `CouncilView` filters out
disenfranchised rivals and hides the section when none remain.

- **Verification:** `rivalSchemes.test.ts` +2 (87 lines); mandated 21 pass (19→21); worldRites +
  propagandaEngine 48 pass; docs/docParity 180 pass; lint clean. Unverified: no E2E/build (focused only).

## 5 · W2-PSYCH-87-01 — the ward carries the whole heir (psych-ward)

An heir collapsed into the asylum ward was rebuilt from defaults on discharge. `AsylumInmate` now
carries `heirSnapshot?: DynastyHeir`; `makeInmate` (propagandaEngine) and the operative-collapse path
(`operativeEngine.ts:333`) snapshot `{ ...heir }`, and `dischargeInmate` restores the snapshot identity
(`{ ...snapshot, psyche: 100, disorder: null, psychState: 'steady' }`), replacing an existing roster heir
of the same id or appending. Legacy saves with no snapshot rebuild as before.

- **Verification:** `asylumDischarge.test.ts` +3 (seeded identity fields, no-snapshot legacy, operative
  collapse); 47 pass (asylumDischarge 7); saveSystem round-trip. Lint had 5 transient errors in
  `ImperiumWorld3DView.tsx:2282-2286` from concurrent skyline-forge (cleared once skyline-forge cast the
  material). Unverified: no E2E/build.

## 6 · W2-FORGE-PROVENANCE-01 + W2-AI-LOOPBACK-01 — provenance and a loopback default (forge-provenance)

- **`asset:check`** (`scripts/asset-provenance.mjs`, 604 lines) walks every `*manifest*.json` under
  `docs/` and verifies advertised sha256/md5/bytes against disk (67 artifacts) and generatorSha256 pins
  against generator files: `12 manifests · 67 artifacts · 0 mismatches`, generator pins 8/8, exit 0. It
  exits 1 on a hash/byte mismatch or missing referenced file, treats "superseded by adoption" as
  non-fatal, and reports stale screenshots as advisories. **12 missing-provenance warnings** (6 generator
  scripts without a `generatorSha256`, 6 manifests without a rebuild recipe) and **4 advisories** (3
  stale screenshot hashes in living-atmosphere-manifest.json + the superseded pre-adoption arena_sand
  baseline) are reported, not papered over. No manifest hash was edited.
- **19th-seat gate:** `scripts/gamedev-wave.mjs` `EXPANDED_87_SEATS = [...EXPANDED_74_SEATS,
  '19-asset-forge.md']`; full review waves >=87 require 19 reports, 74–86 require 18, 19–73 require 16,
  1/13 require 10. `gamedevWaveGate.test.ts` covers 18-of-19 fail-closed at 87, 19/19 pass, 18/18 at 86.
- **Loopback default:** `server.ts:49` uses `resolveListenHost()` → `127.0.0.1` for unset/blank HOST
  (explicit `HOST=0.0.0.0` remains the LAN opt-in); `serverHost.test.ts` includes booting the real
  server with no HOST and asserting the printed URL. E2E launchers already probe 127.0.0.1, so no E2E
  edit was needed.

- **Verification:** `npm run asset:check` exit 0; `assetProvenance.test.ts` 7, `gamedevWaveGate.test.ts`
  11, `serverHost.test.ts` 3, `httpRateLimit.server.test.ts` 2; `gamedev-wave --wave 87 --json` ok:true
  reports:19 missing:[] issues:0; lint clean.

## 7 · W2-PK-01 — Ascetic Observances close the player-kinds loop (pk-ascetic)

The seventh player-kind ("ascetic") had no loop. New `src/game/asceticEngine.ts` adds three observances
— Vow of Alms (30 DA → +8 Auctoritas), Vow of the Empty Cup (0 DA, requires *no* dose this cycle → +5),
Vigil of the Cold Lamp (10 DA → +3) — one per cycle, Auctoritas 0–100, a 3-streak grants the **Ascetic**
title + 25 DA + 2 ethics once, and `advanceGlobalCycle` reconciles a broken streak. Dosing this cycle
(`ViceState.lastPlayerDoseCycle`) invalidates the Empty Cup. Wired into the Household Hub "Vice & Labs"
tab (`ascetic-observances`, `ascetic-observance-*`, `ascetic-auctoritas`, `ascetic-streak`,
`ascetic-title`) and the Codex (`codex-ascetic-title`).

- **Verification:** `asceticEngine.test.ts` 9 + saveSystem 41 = 50 pass; viceEngine 23;
  spectacleInterventions 34; lint clean (the one `serverHost.test.ts:84` HOST error was forge-provenance
  in flight). Unverified: no E2E.

## Red-team

*Filled after the read-only red-team pass returns.*

## Lead verification (whole wave)

- `npm run lint` — clean, exit 0.
- `npm test` — **2,505 tests / 2,505 pass / 0 fail** (was 2,465 after Wave 88 → +40).
- `npm run build` — clean (1.57 s).
- `node scripts/asset-provenance.mjs` / `npm run asset:check` — exit 0, 0 mismatches.
- Docs + parity (`docs.test.ts`, `arenaDocParity.test.ts`, `docParityRegistry.test.ts`,
  `doctrineFidelity.test.ts`) — **214 pass / 0 fail**.
- E2E: `propaganda-mood.mjs` exit 0 (trust 41 → 39, fear 28 → 36, SC 10 → 12 → 18);
  `city-story-truth.mjs` exit 0 (skyline facade loaded + pixel gate).
- git: HEAD `02583c5` (crime-econ auto-committed) atop `1bf9ab5` / `d20d073`; the remaining Wave-89
  files are uncommitted and will be committed selectively (leaving concurrent arena-humiliation /
  office-practica work to its own owners).

## Open / deferred

- Skyline pixel-gate crop should be pinned to the live canvas bbox (literal coordinates drifted after
  Wave 88's first-frame change).
- The 12 missing-provenance warnings (un-hashed generator scripts, no rebuild recipes) and 4 advisories
  from `asset:check` are real follow-up work.
- Skyline software-WebGL path + close-up cameras unsampled; several owners ran focused suites only
  (no E2E/build) as instructed.
