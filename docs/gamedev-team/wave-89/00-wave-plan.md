# Wave 89 — "The Skyline Answers" (implementation wave from the Wave-87 18-seat review)

Derived from the **deferred queue** in `docs/gamedev-team/wave-87/00-synthesis.md` (lines 88–105).
Wave 88 shipped the ten accepted tasks; Wave 89 takes the next seven, each owned by one specialist
subagent, then a read-only red-team pass and a lead validation pass.

## Task table

| # | Task | Owner (subagent) | Source report | Size |
|---|------|------------------|---------------|------|
| 1 | **W2-SKYLINE-01** — one gothic facade sheet for all 8 skyline towers | `skyline-forge` (art refiner + GIMP) | `07-art-refiner.md` | asset + wiring + E2E |
| 2 | **W2-PROP-02** — eight domestic propaganda crafts + belief vector | `propaganda-craft` | `15-propagandist.md` | UI + engine + E2E |
| 3 | **W2-CRIME-ECON-87** — price the fiscus bridge by the denarius | `crime-econ` | `12-crime-economics.md` | small engine |
| 4 | **W2-ZERSETZUNG-02** — dead rivals refuse the knife | `zersetzung-guard` | `14-zersetzung-officer.md` | small engine + UI filter |
| 5 | **W2-PSYCH-87-01** — the same mind comes back (heir snapshot through the ward) | `psych-ward` | `18-psychiatrist.md` | engine + save |
| 6 | **W2-FORGE-PROVENANCE-01** + **W2-AI-LOOPBACK-01** — asset provenance gate + loopback host | `forge-provenance` | `10-deepseek-harness.md` | script + test + one-liner |
| 7 | **W2-PK-01** — Ascetic Observances | `pk-ascetic` | `11-player-kinds.md` | new engine + UI block |

## Shared rules (every owner)

- Repo: `/Users/damientrog/antigravity/Lex-Atlantis-Imperium`. Shared working tree; **do not** `git commit`,
  `git reset`, `git checkout`, `git stash` or revert anything — other agents are editing concurrently.
- Read your source report section **"## Wave-2 task"** first; it holds the file list, acceptance and
  out-of-scope. Stay inside those files. If you must touch a file outside the list, say so in your report.
- Run your focused tests (`./node_modules/.bin/tsx --test …`) and `npm run lint` (tsc --noEmit).
  Do not run the full `npm test` unless cheap for you — the lead does it.
- If lint fails in a file outside your scope and marked as touched by a concurrent agent, note it; do not fix
  someone else's file.
- Docs are gameplay: update the matching guide(s) the report names, and the `DOCUMENTATION.md` parity only
  where the report says so. Parity registry: `src/game/docParityRegistry.ts` (+ `.test.ts`) when the report
  requires a row.
- E2E (only where your acceptance names one): `E2E_CHROME_NO_SANDBOX=1 node <test>.mjs`; the host is busy —
  retry once on CDP/timeout errors and report honestly what passed and what did not.
- When done send the lead a message: **DONE / files / tests run with counts / honest gaps**. No git ops.

## 1. W2-SKYLINE-01 — the skyline wears its stone (`skyline-forge`)

Sources already generated (google-sub, gemini-3.1-flash-image) and staged in
`docs/art/skyline-facade/`:

- `source_a_768x1376.jpg` — **best**: 3 vertical bays × 4 storeys, 12 lancets, amber + 2 cyan, full-bleed
  ink-black basalt, bottom fifth plain masonry.
- `source_b_768x1376.jpg` — 3 bays, brighter cyan-heavy windows (spare).
- `source_c_768x1376.jpg` — 3 bays × 4 storeys but white sky margin at top (spare).

Deliver, per the brief: `public/textures/skyline_gothic_facade.jpg` **768×1536, ≤900,000 bytes** (GIMP script
under `scripts/gimp/` — crop/scale, grade for distance, keep windows warm), manifest
`src/components/world3d/worldTexturesWave87.ts` (`skylineGothicFacade`, `url /textures/skyline_gothic_facade.jpg`,
`attr data-skyline-facade-texture-loaded`, `fallbackAttr data-skyline-facade-texture-fallback`, `repeat [1,1]`,
`purpose`), wiring in `src/components/ImperiumWorld3DView.tsx` after the skyline block (shared `skylineMat`
covers all 8 shells), `src/game/skylineFacade.test.ts`, 3 lines in `tests/e2e/city-story-truth.mjs`
(assert loaded marker, not fallback; do not change `EXPECTED_PICKABLES` 44), docs mention in
`docs/civic-art-direction.md`. Gate: after `city-story-truth` rewrites `docs/screenshots/world-war-footing-live.png`
run the pixel gate from the report (crop (262,484)–(1419,1189), six boxes): near-black ≤40,000, bright (>120)
≥4,000, six-box mean luma ≥42, whole-canvas mean luma ≤51.6, draw calls ≤ pre +1.
Emissive tuning (`skylineMat.emissiveIntensity`, `emissive.setHex`) is allowed to reach the gate — record the
value used. If the gate cannot be met without breaking an out-of-scope rule, say so with the measured numbers.

## 2. W2-PROP-02 — domestic craft in the player's hands (`propaganda-craft`)

All eight `PROPAGANDA_TECHNIQUES` in the War Table domestic block (`propaganda-domestic-<tech.id>`, keep
`propaganda-domestic-white`), each with `· N DA` price + disabled/title; per-craft belief vector in
`DOMESTIC_PROPAGANDA_EFFECTS` read by `computePublicMood`; White must not lose trust, Black must raise fear and
lower trust vs White; legacy save without the optional field returns today's mood exactly. Tests:
`propagandaEngine.test.ts`, `npcSentiment.test.ts`, `cityChronicle.test.ts`; E2E `propaganda-mood.mjs` (totals
read from the effects table, no `+3`/`+4` literals; captions match). Docs `docs/zersetzung-and-propaganda.md` §102
and `docs/gameplay-complete-guide.md` §469. Out of scope: foreign tiering, Relax exploit, per-cycle cap, 40-cap
ids, Best Target column.

## 3. W2-CRIME-ECON-87 — price the fiscus bridge by the denarius (`crime-econ`)

`transferToPersonal` ethics scales with amount, `transferToImperial` dominance scales with amount
(e.g. ethics `clamp(round(2 + sqrt(amt)/4), 4, 100)`, dominance `max(1, floor(amt/500))`); messages name the
real gain. Files: `src/game/financeEngine.ts` (the two functions), `financeEngine.test.ts`, docs
`docs/finance-engine.md` §8.10 and the embezzle line in `docs/gameplay-complete-guide.md`, `censusEngine.test.ts`
only if a constant is read there. New test: 5000-DA call ≥4 ethics deeper than 500-DA; 100 × `transferToImperial(c,1)`
equals one `transferToImperial(c,100)`. Refusals unchanged.

## 4. W2-ZERSETZUNG-02 — dead rivals refuse the knife (`zersetzung-guard`)

`applyZersetzung`: after faction lookup, a `disenfranchised` faction returns `{ ok:false, state: campaign }`
before any DA/Shadow/ledger write (active 25-influence faction still → 16); `whisperOffer` not ready for a dead
rival; CouncilView option list filters `!f.disenfranchised`; new test in `rivalSchemes.test.ts`; docs sentence
"A disenfranchised rival cannot be targeted." in `docs/zersetzung-and-propaganda.md`. Files:
`propagandaEngine.ts`, `worldRites.ts`, `CouncilView.tsx`, `rivalSchemes.test.ts`. Run
`rivalSchemes.test.ts operativeDirective.test.ts civicRolesEngine.test.ts`.

## 5. W2-PSYCH-87-01 — the same mind comes back (`psych-ward`)

`heirSnapshot?: DynastyHeir` on `AsylumInmate`; snapshot at the heir-branch `makeInmate` call
(`propagandaEngine.ts` ~:356) and the operative inmate literal (`operativeEngine.ts` ~:319-331);
`dischargeInmate` (`benevolenceEngine.ts` ~:238-276) restores the snapshot with `psyche:100`, `disorder:null`,
`psychState:'steady'`, legacy rebuild only when no snapshot. Tests: `asylumDischarge.test.ts` (male heir seeded
`ageCycles:14`, `stats.might:19`, `inheritedTraitIds`, `persona`, `combatXp:80`, `madchen.graduated:true`,
`isDesignatedHeir:true`; drive real collapse; care ×4; discharge; assert identity fields; plus legacy-rebuild
test), `saveSystem.test.ts` round-trip `normalizeCampaign` keeps `heirSnapshot`. Docs
`docs/family-relationships.md:310` + `docs/office-practica.md` §XIX wording "full record restored".

## 6. W2-FORGE-PROVENANCE-01 + W2-AI-LOOPBACK-01 (`forge-provenance`)

- New `scripts/asset-provenance.mjs`: walk `docs/blender/*_manifest.json` + `docs/art/living-atmosphere-manifest.json`,
  schema adapters (`exports.glb`, `glb`, `files[]`, `assets[]`), verify `bytes`/`sha256` where present,
  `generatorSha256` vs generator file, report missing provenance; `--json`. New `src/game/assetProvenance.test.ts`
  (covers all manifests; temp fixture with one changed byte fails). `package.json` script
  `"asset:check": "node scripts/asset-provenance.mjs"`. Fix `docs/gamedev-team/README.md` + `LEARNINGS.md`
  19th-seat/16-16 text and `scripts/gamedev-wave.mjs` if it still expects 18 for wave 87 — report says acceptance
  `node scripts/gamedev-wave.mjs --wave 87 --json` → `missing: []` only after the 19th brief is required and the
  gate test covers 19/19 (do this carefully so existing waves 1–86 still pass).
- `W2-AI-LOOPBACK-01`: `server.ts:49` HOST default → `'127.0.0.1'`, add `resolveListenHost` unit test +
  default-host boot test (existing server tests always pass HOST 127.0.0.1). One line + test.
- `node scripts/asset-provenance.mjs` → exit 0; print `N manifests · M artifacts · 0 mismatches`.
  Do NOT rebuild GLBs/textures.

## 7. W2-PK-01 — Ascetic Observances (`pk-ascetic`)

New `src/game/asceticEngine.ts`: `OBSERVANCES` (e.g. Vow of Alms 30 DA → 8 Auctoritas; Vow of the Empty Cup
forgo a dose → 5; Vigil of the Cold Lamp 10 DA → 3), `canKeepObservance`, `keepObservance`, `asceticTitle`;
one observance per cycle; streak grows on consecutive cycles; `Auctoritas` 0–100; Codex label **Ascetic** on a
3-cycle streak + one-time small civic reward (paid exactly once, not at 4). `types.ts` `asceticVow?:
{ streak, total, lastCycle }` + `auctoritas?: number`; `saveSystem.ts` defaults/normaliser (`{streak:0,total:0,lastCycle:-1}`, 0);
`HouseholdHubPanel.tsx` one "Ascetic Observances" block in the existing Vice & Labs tab (`data-testid`
`ascetic-observance-<id>`, `ascetic-auctoritas`, `ascetic-streak`); `docs/gameplay-complete-guide.md` paragraph.
New `asceticEngine.test.ts` per report acceptance (5 cases) + `saveSystem.test.ts` round-trip. No new screen/route.

## Verification (lead)

1. `npm run lint`; `npm test` (all); `npm run build`.
2. Read-only `redteam-89` on the whole diff.
3. E2E where relevant (`city-story-truth`, `propaganda-mood`, `world-dynamic-rebuilds` regression).
4. Docs parity (`docs.test.ts`, `arenaDocParity.test.ts`, `docParityRegistry.test.ts`), `asset:check`.
5. `docs/gamedev-team/wave-89/00-report.md` + LEARNINGS + `DOCUMENTATION.md` bullet; commit.
6. Timeline tree `tree-bb8879144ec31bc2` → done.
