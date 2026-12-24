# Wave 92 — 08 acta-board (W2-LORE-91-01: live three-line inscription on the Forum's Acta Diurna)

**Owner handle:** acta-board · **Shared task:** task-27 · **Baseline HEAD:** 3817920 · **Date:** 2026-12-24

## Verdict

**PASS** for W2-LORE-91-01, with one out-of-scope doc line left to the lead (see Wave-2 task).
The Forum's bronze board is now a **live CanvasTexture reading face** painted from a pure
`actaDiurnaInscription(campaign)`: three lines — cycle + newest headline, war footing, newest
pending dispatch — clipped at a word boundary to `ACTA_FACE_LINE_MAX = 56`. It re-etches
(re-draws + wet-brass wipe + brief emissive lift) when the inscription `key` changes and skips the
wipe under reduced motion. The board now faces north across the Forum (it used to face a brick
wall 1.1 m away) and the roster click frames it; the re-shot
`docs/screenshots/acta-diurna-live.png` shows the face at 565×295 px of the 1147×720 canvas with
all three seeded lines readable, **zero overlapping venue-label boxes**, and no label card on the
face. F-04 is closed: the dossier header names the cycle of the act it prints (seeded: "Cycle 37")
and the footer is diegetic. `actaDiurnaBoard` / `actaDiurnaCrierLine` copy is byte-identical; no
new save field, pickable (45), asset or state.

Files changed (no commit):

- `src/game/actaDiurna.ts` — +84 / −4: `ACTA_FACE_LINE_MAX`, `ActaDiurnaInscription`, `actaDiurnaInscription`.
- `src/game/actaDiurna.test.ts` — +283 / −2: 3 new tests + wiring pins.
- `src/components/ImperiumWorld3DView.tsx` — +459 / −34: face texture, re-etch, camera, label collision, QA probe, dossier copy.
- `tests/e2e/acta-diurna.mjs` — +138 / −1: face/cycle/venue-QA assertions.
- `docs/screenshots/acta-diurna-live.png`, `docs/screenshots/acta-diurna-dossier.png` — re-shot by the passing E2E.
- this report.

Not touched: `strategyEngine.ts`, `propagandaEngine.ts`, `CombatArena3D.tsx`, `cityChronicle.ts`,
`src/game/cityStory*.ts`, `public/`, `docs/civic-life-and-quarter.md`, `tests/e2e/city-story-truth.mjs`.

## Evidence inspected

- Spec: `docs/gamedev-team/wave-91/05-storyteller-lore.md` (W2-LORE-91-01 ruling, F-04),
  `docs/gamedev-team/wave-92/00-synthesis.md`, `docs/gamedev-team/wave-91/00-wave-plan.md`.
- Engine: `src/game/actaDiurna.ts` (board/crier helpers, `clipActaHeadline`, `ACTA_DIURNA_NO_DISPATCH_LINE`,
  `ACTA_DIURNA_SITE`), `src/game/cityChronicle.ts` (`cityMoodLine`, `cityWarFooting`), `src/game/types.ts:3294` (`cycle`).
- World: `src/components/ImperiumWorld3DView.tsx` — Acta block (4102–4215; face canvas 4168–4360),
  QA probe (6812–7027), animate (8273–8315), label LOD (8712–8845), cleanup (8895–8905),
  dossier (9636–9730), roster click (10160–10180); `createLabelSprite`, `isVenueLabel`, `isDistrictLabel`.
- Tests read: `src/game/actaDiurna.test.ts` (all; 15 pre-existing + 3 new + pins), `tests/e2e/acta-diurna.mjs`,
  `tests/e2e/world-label-legibility.mjs` (overlap metric: positive-area rect intersection; overview gate),
  `tests/e2e/app-driver.mjs:72–99` (see Finding 6).
- Runtime outputs: `/tmp/acta-e2e-final.log` (passing JSON), `/tmp/acta-npm-test.log`, `/tmp/acta-label-e2e2.log`,
  `/tmp/acta-build-final.log`, `git diff --check`, `git status --short`.
- Screenshot review: `docs/screenshots/acta-diurna-live.png` (1440×900), `docs/screenshots/acta-diurna-dossier.png`.

## Findings

1. **The base was not a face.** The slab's ink face sat at local z = +0.095 (facing +z / south) and the
   Marble columbarium wall stands 1.1 m in front of the site (z 10.27), while the generic roster camera
   (entity + (3.6, 3.8, 4.8)) looked at that brick wall; the old capture showed a wall and stacked labels.
   `actaDiurnaGroup.rotation.y = Math.PI` (`ImperiumWorld3DView.tsx:4124`) turns the reading face north
   into the open Forum. `ACTA_DIURNA_SITE` is unchanged (footprint/walk-mask tests unaffected).
2. **Pure inscription** (`src/game/actaDiurna.ts:241–316`): `ACTA_FACE_LINE_MAX = 56`;
   `actaDiurnaInscription(campaign) → { key, lines: readonly string[] }`, `key = lines.join('\n')`.
   - line 1 `CYCLE <n> — “<headline>”` (cycle from `board.chronicle.cycle`; undated → `CYCLE — “…”`;
     silent chronicle → `CYCLE <campaign.cycle> — NO ACT IS POSTED`, no cycle → `NO ACT IS POSTED THIS CYCLE`),
     headline clipped with `clipActaHeadline` to the remaining budget (43 chars fresh/seeded);
   - line 2 `HOSTILE WAR · <n> POWER(S)` (singular at 1) or `PAX`;
   - line 3 `UNANSWERED — “<title>” — <actorName>` (title/actor each clipped at a word boundary, actor
     gets ~45 % of the 38-char room and spare characters are handed back), or the authored
     `ACTA_DIURNA_NO_DISPATCH_LINE` when no dispatch is pending. Title + actor only — never body/outcome.
   - every line is finally run through `clipActaHeadline(line, 56)`, so the 56-char invariant also
     holds for a pathological cycle number. Fresh: `CYCLE 1 — “Trial of Spirit Summons Issued (§9999.9999)”`,
     `HOSTILE WAR · 3 POWERS`, `No dispatch waits upon the city’s answer.` Seeded (cycle 37, 300-char
     headline, pending "The harbour tithe" / "Nyx of the Harbour"):
     `CYCLE 37 — “act00 act01 act02 act03 act04 act05 act06…”`,
     `HOSTILE WAR · 3 POWERS`,
     `UNANSWERED — “The harbour tithe” — Nyx of the Harbour` (53 chars, fits whole).
3. **Live face** (`ImperiumWorld3DView.tsx:4168–4360`, animate `8273–8315`): 640×360 canvas → `THREE.CanvasTexture`
   (SRGB, LinearFilter, no mipmaps) on a dedicated face material (Lambert on software GL, Standard otherwise)
   with `map` + `emissiveMap`; pushed to `staticTextures` (disposed in cleanup). Engraved-bronze design:
   double frame, corner rivets, tracked `ACTA DIURNA` masthead + lozenge, the three lines (serif, fit-to-width,
   Cinzel renders lowercase as small caps — Roman inscription look), footer "BY ORDER OF THE STATE CRIERS".
   Each frame: if `campaignRef.current` changed → recompute the inscription; if `key` changed → attr
   `data-acta-face-key` / `data-acta-face-lines` on the world host update, then the **wet-brass re-etch**:
   previous face → next face wiped left→right over 0.9 s (`ACTA_ETCH_SECONDS`) with a moving bright band,
   `emissiveIntensity = 0.5 + 0.55·(1 − t)`, committing at t ≥ 1. Reduced motion (and the setup-time
   first paint, where `reducedMotion` is not yet declared) commits immediately. No new timers: it rides
   the existing `requestAnimationFrame` loop, reads only `campaignRef.current`, writes no state.
4. **Framing.** A dedicated `entity_acta_diurna` branch in the roster click (10167–10180) sets
   target `(2.9, 1.42, 8.95)` and camera `(2.9, 2.2, 5.95)` (OrbitControls `minDistance 3.2` clamps it to
   `(2.9, 2.21, 5.85)`). Measured by the QA probe: face rect 565×295 px, centred; `visibleOther = 1`
   (FLAMEN AETHERIS, top-right, does not touch the face); `visibleVenue = 1` (LIBITINARIUS, top-left).
5. **Label collision fix.** The label LOD pass only ever withdrew `other` cards; venue cards were never
   collision-checked. At the Acta camera the dynamic agent label **Libitinarius** (an autonomous citizen
   whose `agent.name` matches the case-insensitive `isVenueLabel` regex, so its kind is `venue`) sat on
   the static GLB card **LIBITINARIUS — Undertaker of the Marble** by 348×92 px, and two more defects
   surfaced while fixing it: (a) a venue sprite behind the camera still had `visible = true` and a
   screen-sized phantom rect; (b) a behind-camera **district** sign ("CHANCERY OF THE VEIL", ndc x −0.89)
   was `visible` and its phantom rect made the new venue pass withdraw every real venue card.
   Fix (`ImperiumWorld3DView.tsx:8752–8845`): `viewDepth > 0` on all three tiers; the kept set is
   district rects, then venue rects sorted nearest-first (a colliding venue is withdrawn), then `other`
   rects colliding with any kept card → hidden. Thresholds unchanged (width > 4 px and height > 2 px).
   Final frame: `venueOverlaps: []`, venue cards do not intersect the face rect, no `other` card
   intersects it (asserted in the E2E).
6. **QA probe extension** (`collectWorldLabelQa`, 6812–7027): new `venueLabels[]` (title, visible,
   `onScreen`, distance, centerPx, sizePx, rectPx), `venueOverlaps[]` (same positive-area metric as
   `world-label-legibility.mjs`), `otherLabels[]`, `actaFaceRect`. `onScreen` is true only when the
   sprite is in front of the camera (`venueViewZ > 0`) and its card rect intersects the canvas —
   without that, the behind-camera 'Executioner' sprite produced a 2 000 000 px phantom rect.
   Existing fields unchanged; overview gate still sees 6 district titles, `visibleVenue === 0`, `visibleOther === 0`, no overlaps.
7. **F-04 copy.** Dossier block header: `Acta Diurna · Cycle ${acta.chronicle.cycle}` (9655–9657;
   `Acta Diurna · Undated act` when cycle is null; `Acta Diurna · No act posted` when silent). Footer:
   "By order of the state criers — the city’s temper, its war, its newest act and the dispatch that still
   waits are cut into this bronze at dawn." The strings "Posted this cycle" / "The board writes nothing."
   are gone from the Acta dossier (the remaining "writes nothing" hits are other entities' dossiers).
   Nocturne's own footer was not touched.
8. **E2E build pitfall (watch out when re-running).** `AppDriver.start` (`tests/e2e/app-driver.mjs:72–99`)
   only runs `npm run build` when `build: true` or `dist/index.html` is missing; otherwise it spawns the
   server with `NODE_ENV=production` and serves the **existing `dist/`**. Runs against a stale dist
   silently tested an older bundle (my first two "failures" were exactly this). Use
   `CITY_STORY_E2E_BUILD=1` or run `npm run build` first. Under the shared machine's load (avg 18–46)
   several runs died on CDP transport (`CDP WebSocket closed`, `Runtime.evaluate timed out`); passing
   runs are listed below, and a retry after load settles succeeds.
9. **Results (actual, final state, after the temp probe was removed):**
   - `./node_modules/.bin/tsx --test src/game/actaDiurna.test.ts` → **17 pass, 0 fail**.
   - `CITY_STORY_E2E_BUILD=0 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/acta-diurna.mjs` (fresh `dist` from
     `npm run build`) → **exit 0**, `ok: true`, `pickables: 45`; fresh lines as in Finding 2; seeded
     clipped 138 chars; `faceLines` = the three seeded lines above; `frameVenues: ["LIBITINARIUS"]`,
     `frameOtherCards: ["FLAMEN AETHERIS"]`, `faceRectPx: [565, 295]`, `venueOverlaps: 0`;
     screenshots re-shot (`acta-diurna-live.png` 717 761 B, `acta-diurna-dossier.png` 474 323 B);
     `driver.clearErrorsAndAssertClean('acta-diurna')` passed.
   - `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-label-legibility.mjs` → **exit 0** on retry
     (first attempt died at `Page.captureScreenshot`, CDP WebSocket closed under load).
   - `npm test` → **tests 2568, pass 2568, fail 0** (73.8 s).
   - `npm run lint` → exit 0, no output.
   - `npm run build` → exit 0 (`✓ built in 2.70s`, the bundle was rebuilt after the last source edit).
   - `git diff --check` → clean. `grep -rn "TEMP-ACTA\|__lexActa" src tests` → no hits.
   - `city-story-truth.mjs` (not modified by this task) was attempted twice as a regression check:
     both runs died on CDP transport (`Runtime.evaluate timed out`, then `CDP WebSocket closed`) under
     the same load; **no assertion failure was seen and this is not a passing result**. Re-run when the
     machine is quiet.
10. **Test additions** (`src/game/actaDiurna.test.ts:431–660`): "the bronze face sets cycle + headline,
    war footing and the pending dispatch" (fresh/peace/single hostile/no chronicle/undated/no dispatch),
    "every face line fits ACTA_FACE_LINE_MAX and clips at a word boundary" (300-char headline, long
    dispatch, unbroken 120-char token, huge cycle), "the face key changes iff a line changes, and reading
    the face never writes state". Wiring pins (in the existing pin test) assert the view imports/uses
    `actaDiurnaInscription(campaignRef.current)`, `new THREE.CanvasTexture(actaFaceCanvas)`,
    `actaDiurnaGroup.rotation.y = Math.PI`, `data-acta-face-lines`, the `Acta Diurna · Cycle …` header,
    and the absence of the old "Posted this cycle" / "The board writes nothing." Acta copy.
    `tests/e2e/acta-diurna.mjs` adds: `readActaFace`, face-line assertions fresh + seeded, exact seeded
    `faceLines`, cycle-37 header, and the frame QA block (camera target, face rect size/centre,
    `visibleVenue ≥ 1`, pairwise venue rect overlap = false, `venueOverlaps[]` empty, no venue or other
    card collides with `actaFaceRect`).

## Wave-2 task

**W2-DOCS-91-01-FOLLOWUP — one-line guide note for the live Acta face (lead, outside task-27 write scope).**
Add to `docs/civic-life-and-quarter.md` (Wave 90 Acta Diurna section): the board's face is now a live
three-line inscription (`actaDiurnaInscription`, 56-char word-boundary clips) on a CanvasTexture that
re-etches when the text changes, and the dossier header names the printed act's cycle. No code change.
Acceptance: one sentence, docs-only. Also re-run `city-story-truth.mjs` and finish the
`world-label-legibility.mjs` confirmation on a quiet machine if a clean sweep is wanted (both were
CDP-transport flaky under load; the latter passed on retry, the former produced no assertion). Runner-up
(low priority, owner `lead`): consider naming an autonomous agent "Libitinarius" a non-venue kind (it is
a citizen, not a plate) — the new venue collision pass already hides the duplicated card, so this is
cosmetic only.

## Confidence

**High** that W2-LORE-91-01 is met: the pure function and clipping are unit-tested (17/17), the world
wiring is pinned by source assertions, the real production bundle passed `acta-diurna.mjs` (exit 0) and
I viewed the 1440×900 screenshot — all three seeded lines are readable on the centred bronze face,
one venue card (LIBITINARIUS) is visible with `venueOverlaps = 0`, and the dossier shows "Cycle 37".
`npm test` 2568/2568, `npm run lint` clean, `npm run build` clean, `git diff --check` clean; the
label-legibility gate passed on retry. **Medium** on broad E2E regression coverage: `city-story-truth.mjs`
could not complete while the shared machine was at load 18–46 (CDP transport death, not an assertion),
and several E2E invocations of other scripts are being run concurrently by peers against the same
`dist/`. **Not verified:** that the E2E one-line doc note is present (left to lead), and behaviour on a
real GPU (all captures ran on this machine's headless Chrome).
