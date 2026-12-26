# Wave 120 — Harness: the Zersetzung duel re-derived in the browser proof, and the wall at the Acta

**Seat 10 · DeepSeek Harness · browser-proof lane.** Re-derived `tests/e2e/jungen-shadow-proof.mjs` for the Wave 119
Zersetzung duel, registered the Wave 118 draft `tests/e2e/world-stage-proof.mjs` in the fleet manifest and README,
and reports exactly what the real headless-browser run did.

## Verdict

**PASS for the fleet manifest/README and for the re-derived proof's ledger assertions — PARTIAL for the browser run.**
`node --test tests/e2e/fleet-manifest.test.mjs` is 3 pass / 0 fail (78 files, 62 focused); `./node_modules/.bin/tsc --noEmit`
exits 0. The re-derived proof ran in headless Chrome through boot → seed → initial-state → darkness roll → advance
cycle → Zersetzung rite on a named target → the Zersetzung duel → deed → screenshot → Quick Resume reload with every
ledger assertion green, then reached the pre-existing `acta` phase and died there on the headless CDP socket (1006) the
moment the 3D Imperium tab was clicked. That is **Unverified** territory: the Acta Diurna whisper and the Wave 120
world-stage chips (`world-stage-technique`, `world-stage-gang`) were not observed in a browser by this seat.

## Evidence inspected

- `docs/gamedev-team/wave-120/00-brief.md:11-12,22-27,33-34,50` — the stale STRIKE table, the manifest drift, the
  seat-08 banner contract, the one-run instruction and the report contract.
- `src/game/zersetzungResolver.ts:66-80,479,499-509,623` — reward 10 / heat 8 / gang share 0.25; seed
  `cycle|heirId|targetId|zersetzung|techniqueId|attemptsBefore` at :479; gang share at :509.
- `src/components/SchoolStrikePanel.tsx:286,303,318` — `jungen-zersetzung-technique-<heir>`, `jungen-gang-call-<heir>`,
  `jungen-zersetzung-choice-<heir>`; `:252-269` the palette button with `schoolStrikeOptions`.
- `src/components/JungenOperationsPanel.tsx:287,361,239` — rite target picker; proof is `{ targetId, targetName }` only.
- `src/game/jungenEngine.ts:535,718` — `beliefErosion: Math.max(0, proof.beliefErosion ?? 0)` and the seal message.
- `src/game/jungeTargetOps.ts:431-476` — `jungeStrike` returns the resolver outcome as `outcome.zersetzung`.
- `src/App.tsx:4024-4033,4063` — `onJungeStrike` and `onPerformJungenRite` call `openWorldStage` with the target.
- `src/components/ImperiumWorld3DView.tsx:10294,10306,10796-10797,9912,9921` — the Acta board's dossier gate, the
  roster row that selects it, and the two conditional stage chips.
- Run logs in `/tmp`: `jungen-shadow-proof-120.log` (run 1), `-120b.log` (run 2), `-120c.log` (SWIFTSHADER),
  `-120d.log` (retry), `-120e.log` (fresh browser, no theater retarget), `-120f.log` (theater retarget).

**Edited by this seat**

- `tests/e2e/jungen-shadow-proof.mjs` — re-derived from Wave 116 (696 lines) to 860 lines.
- `tests/e2e/fleet-manifest.json` — `world-stage-proof.mjs` entry at :422, counts 78 / 62 at :6, :11.
- `tests/e2e/README.md` — inventory and World3D group list (`:72`), footer note (`:144`).
- `docs/gamedev-team/wave-120/10-harness.md` (this report).

## Findings

**H-01 — A plain `node tests/e2e/jungen-shadow-proof.mjs` tests the last production build, not the working tree.**
`tests/e2e/app-driver.mjs:311-323` runs `npm run build` only when `build` is set (`CIVIC_E2E_BUILD=1`) or
`dist/index.html` is missing; the server is spawned with `NODE_ENV: 'production'` (`:136`). Run 1 (12:10) found an
11:39 `dist` and failed at `initial-state` with an empty technique select. `CIVIC_E2E_BUILD=1` rebuilt dist (12:13) and
the proof then passed initial-state through the reload. Wiring note for the lead: the README command should carry
`CIVIC_E2E_BUILD=1` whenever source changed (or the driver should refuse a stale dist).

**H-02 — The re-derivation is pinned to the resolver's numbers and they match in the browser.** Log lines from run 2:
- rite: target `agent_aurelia` / `Aurelia-VII`, cycle 2, `beliefErosion` 0, darkness 21 + 18 = 39 (`tests/e2e/jungen-shadow-proof.mjs:533-583`).
- strike: `character_assassination` on `agent_gladiator` / `Gladiator-XI` — `psycheAfter` 82, `humAfter` 30, ghost false,
  removed false, darkness 10, heat 8, gang brother Titus Umbra darkness 3 (`:601-688`); dinarii debited 90 (cost),
  `method === 'zersetzung'` in the saved op and after reload (`:760-770`).
- After Quick Resume: `reloaded operation method zersetzung` logged (`:775`) — the saveSystem normalizer (`:1662`) keeps it.
- The old flat STRIKE table (60 DA / 0.55) is gone; the eleven-row ZERSETZUNG table at `:51-63` matches
  `ZERSETZUNG_ROUND_TECHNIQUES`; the technique label check `:397-398` pins `Simple Sabotage · 45 DA · 74% · psyche −8 · humiliation +6`.

**H-03 — A named-target rite still carries no belief erosion.** The picker proof is only `{ targetId, targetName }`
(`JungenOperationsPanel.tsx:239`), so `jungenEngine.ts:535` seals with `beliefErosion: 0` (observed, and asserted at
`tests/e2e/jungen-shadow-proof.mjs:559`). The Wave 120 fix is real — the rite names Aurelia-VII, not the Junge — but a
rite alone earns no erosion; the graduated strike is where erosion comes from. Flagging for the owner, not patching it.

**H-04 — The acta phase after the reload is a hard wall, in two independent ways.**
- `driver.clickNavTab(/^3D Imperium$/i)` after Quick Resume killed the CDP WebSocket with code 1006 twice in a row
  (runs 120b and 120d: `CDP Input.dispatchMouseEvent (#163) aborted while in flight`). `SWIFTSHADER=1` (120c) died
  even earlier, at `seed`, with `GPU state invalid after WaitForTokenInRange` (CDP 1006).
- A fresh-browser hand-off (read the archive `localStorage`, close the driver, boot a new AppDriver, load the archive
  through the Save dialog's Load Autosave; `tests/e2e/jungen-shadow-proof.mjs:795-830`) got the 3D view to mount only
  after retargeting `payload.theater` from `polity` to `world3d` (`:807-814`) so the view is not unmounted/re-mounted.
  Run 120f reached `world3d-view` that way, then failed on `world3d-acta-diurna` after 9 s.
- Root cause of that last timeout: the board renders only inside the dossier when `selectedEntity.id === 'entity_acta_diurna'`
  (`ImperiumWorld3DView.tsx:10294,10306`), and only the roster row sets it (`:10796-10797`). Wave 116's order waited for
  the board BEFORE clicking the roster row — an order that can never pass. Reordered at `:834-837`; **not re-run**
  (lead timebox). The fresh-browser hand-off and the reordered wait are therefore Unverified.

**H-05 — World-stage chips and the in-citadel stage are not proven by this lane.** `tests/e2e/world-stage-proof.mjs`
is registered (focused, group `world3d-art-perf`, `fleet-manifest.json:422`) but no run of it was made in this wave by
this seat (no `world-stage-proof` log exists in /tmp). The re-derived `jungen-shadow-proof.mjs` asserts no `world-stage-*`
DOM (the two chips are at `ImperiumWorld3DView.tsx:9912,9921`): the stage's technique and gang chips remain Unverified.

**H-06 — Fleet manifest drift is closed.** Before: `node --test tests/e2e/fleet-manifest.test.mjs` 2 pass / 1 fail
(`on disk but missing from fleet-manifest.json: world-stage-proof.mjs`). After adding the focused entry and fixing the
README World3D count (13 → 14): 3 pass / 0 fail; counts `total 78`, `focused 62`, `registeredTests 248` unchanged.

**Wiring notes for the lead:** (a) put `CIVIC_E2E_BUILD=1` in the README command; (b) the reordered acta read is the
one thing to rerun before trusting the whisper; (c) `onPerformJungenRite` (`App.tsx:4040-4075`) leaves a
`worldStageRequest` in state while the player is still in Polity — it would replay on a later 3D entry in the same session.

## Wave-2 task

**W2-HARNESS-120-01 — Re-run the reordered Acta hand-off, then prove the world-stage technique and gang chips in a
real browser**

After the reorder at `tests/e2e/jungen-shadow-proof.mjs:834-837`, rerun `E2E_CHROME_NO_SANDBOX=1 node
tests/e2e/jungen-shadow-proof.mjs` end to end (fresh-browser hand-off, theater `world3d`) and confirm the Acta Diurna
whisper line `… is said to have turned on their friends.` renders. Then run `tests/e2e/world-stage-proof.mjs` and assert
`world-stage-technique` (e.g. Character Assassination) and `world-stage-gang` (Titus Umbra) during `impact`/`hold`,
plus one stage per deed and camera restore. Finally make `CIVIC_E2E_BUILD=1` the documented default so no proof ever
reads a stale dist.

## Confidence

**High** on the manifest/README (test output: 3 pass / 0 fail) and on the re-derived assertions through the Quick
Resume reload (runs 120b and 120d logged every ledger value quoted above from the app's own autosave; no run printed
`JUNGEN_SHADOW_PROOF_OK`).
**Medium** on the fresh-browser hand-off: run 120f observed `world3d-view` mounted after the theater retarget, but the
reordered board wait was not executed.
**Low / Unverified**: the Acta Diurna whisper, `world-stage-technique`, `world-stage-gang` and `world-stage-proof.mjs`
were never observed rendering in a browser in this wave. Nothing here claims a browser pass for them.

**Read-only footer — files changed by this seat:** `tests/e2e/jungen-shadow-proof.mjs`, `tests/e2e/fleet-manifest.json`,
`tests/e2e/README.md`, `docs/gamedev-team/wave-120/10-harness.md`; the proof also rewrote
`docs/screenshots/jungen-shadow-proof-live.png` and `CIVIC_E2E_BUILD=1` rebuilt `dist/`. No app source, engine, doctrine,
other seat's report or git commit was touched. `node --check` on the proof: OK. `tsc --noEmit`: exit 0.
