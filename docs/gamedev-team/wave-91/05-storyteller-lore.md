# Wave 91 — Storyteller + Lore Review

*Seat 05 — Storyteller + Lore. Read-only snapshot at HEAD `38179203d3f20be6d6b57b0c241f13b90b62723a` (`3817920`,
2026-12-24 00:54 +0100), read 00:56–01:10 Europe/Brussels. Working tree was already dirty:
`M docs/gamedev-team/README.md`, `?? docs/gamedev-team/wave-91/`.*

## Verdict

**Conditional pass (C+).** The *written* canon of the three new systems holds. The Trial of the Thumb's ledger is
disciplined: once per campaign, skippable, never a purse, XP, gladiator win or remains;
`recordArenaTrialVerdict` stores only `{completed, verdict, cycle}` under `vetting.arenaTrial`; the verdict layer
refuses `slay`; the guide returns to *Answer Examinator-III (0/4 Inquiries)*. The Acta Diurna read model is honest to
its own rule: mood, war footing, newest chronicle act and newest *pending* dispatch only — no hidden body, response
or outcome; blank and corrupt entries fall back quietly; The Veteran Citizen's crier line carries exactly those four
lines. The ascetic vows (*Vow of Alms*, *Vow of the Empty Cup*, *Vigil of the Cold Lamp*) are named in the register
the rest of the city uses.

The **city still does not tell that record in 3D.** The Acta Diurna's bronze face is a static ink box with six fixed
brass rules, and the source says so in as many words ("the mesh itself is static"); the four live lines exist only in
the HTML block under the canvas. The e2e capture that is supposed to show "the in-world board label" shows the
board's label colliding with *Civic Post II* and *Veteran Citizen*, a *Libitinarius* plate filling the bottom of the
frame, and no legible bronze reading face at all. That is Wave 90's task, not Wave 87's, so the "city reads back"
claim was made one layer short of the street. Worse, the board's own dossier footer is still implementation
language — "The board writes nothing." — in the same breath as the crier's boast.

The new **arena trial also borrows the lethal show's voice wholesale.** Its heading says "NONLETHAL TRIAL" and its
verdict says "spare their blood", yet the first fallen fighter trips the same `MORS` finisher banner and the same
barker `kill`/`finisher` pools ("one more name for the Libitinarius", "will not rise"), because neither path knows
about `arena_trial`. The bespoke header prints "IMPERATOR PRESENT" over a `Civis Aspirans` at vetting, the barker's
closing line is always the Imperator's, and the trial's verdict CTA reads "THE CROWD ROARS — RETURN TO THE ARENA"
although it returns to the inquiry docket. And the humiliation rig, the one place the game goes for comedy, breaks
register: "Suck on that, champion!", "only a legend in a diaper", a pram and a rubber chicken under a headline whose
non-trial twin is rendered with the gravity of *IMPERIAL JUDGMENT / FATALITY*. The dark premise survives; the mockery
reads as a modern schoolyard gag.

So: **pass for the canon and the ledgers; conditional on giving the board its ink and the trial its own nonlethal,
non-imperial voice.** One vivid beat is proposed below (`W2-LORE-91-01`); the trial voice fix is the runner-up and
should be taken in the same wave if capacity allows.

## Evidence inspected

- `git rev-parse --short HEAD` → `3817920`; `git log -1` → 2026-12-24 00:54:01 +0100; `git status --short` →
  `M docs/gamedev-team/README.md`, `?? docs/gamedev-team/wave-91/`; time sampled 00:56:49 +01:00.
- `src/game/actaDiurna.ts` (256 lines, read in full); `src/game/arenaTrial.ts` (48 lines, read in full);
  `src/game/arenaBarker.ts` (475 lines, read in full); `src/game/arenaHumiliation.ts:1–44` (all 5 prop defs);
  `src/game/asceticEngine.ts:1–90, 115–176`; `src/game/arenaShow.ts:780–802`; `src/game/combatEngine.ts:2145–2200`;
  `src/game/progressionGuide.ts:330–370`.
- `src/components/CombatArena3D.tsx:1885–1950` (finisher hold/banner), `:4328–4372` (`spectacleImperatorPresent`,
  `showHeading`), `:5108–5140` (spectacle header + trial controls), `:6440–6510` (barker box + finisher markup),
  `:6700–6878` (trial verdict panel, thumbs, conclude CTA); `src/components/ImperiumWorld3DView.tsx:4100–4182`
  (Acta mesh), `:8995–9055` (Amphitheatrum prompt), `:9236–9275` (Acta dossier), `:9440–9450` (same "writes nothing"
  pattern); `src/components/HouseholdHubPanel.tsx:844–884` (ascetic observances).
- `src/App.tsx:1245–1263, 1948–2040` (trial return, `handleSkipArenaTrial`, `recordArenaTrialVerdict`);
  `src/game/arenaTrial.ts`; `tests/e2e/acta-diurna.mjs` (camera/shot flow); `tests/e2e/arena-trial.mjs` (165 lines,
  from the docs claim, not re-read in full).
- Screenshots viewed at 1440×900: `docs/screenshots/acta-diurna-live.png`, `acta-diurna-dossier.png`,
  `arena-trial-prompt-live.png`, `arena-trial-verdict-live.png`, `arena-trial-humiliation-live.png`,
  `arena-fatality-strike-settled-live.png`, `arena-humiliation-strike-settled-live.png`.
- Docs: `docs/doctrine-feedback-wave-two.md` §6 (Trial of the Thumb), §4–5, §8; `docs/civic-life-and-quarter.md`
  Wave 90 Acta section + source map; `docs/gamedev-team/wave-91/00-wave-plan.md`;
  `docs/gamedev-team/wave-87/05-storyteller-lore.md`; `docs/gamedev-team/wave-91/10-deepseek-harness.md` (head only,
  for format).
- Test inventory: `src/game/actaDiurna.test.ts` (15 tests), `src/game/arenaTrial.test.ts` (5 tests);
  `src/game/arenaBarker.test.ts` has no trial case (grep for `trial` → 0).
- Greps: `Trial of the Thumb` / `arena_trial`, `IMPERATOR PRESENT`, `Suck on that`, `diaper`,
  `board writes nothing`, `spectacle: true`, `ascetic` in `ImperiumWorld3DView.tsx` (0 hits).
- **Not run:** `npm test`, `npm run lint`, `npm run build`, any E2E/browser, Blender, GIMP, image generation. The
  2,544-pass baseline is the plan's number, not my measurement.

## Findings

What already holds — keep it: the trial's state contract is exactly what the docs claim (`arenaTrial.ts:20–48`;
ledger `{completed, verdict, cycle}` with skipped/spared/humiliated); the Acta read is pure and deterministic,
quotes mood and war verbatim from `cityMoodLine` / `cityWarFooting`, prints the pending dispatch's title + actor
only, never a resolved one, and clips a long headline at a word boundary to ≤ 140 ending `…`; the Veteran Citizen
dossier is now the crier and the old 2D-plate copy is gone (`ImperiumWorld3DView.tsx:949–956`); 45 pickables, no new
asset, no new save field.

### F-01 · P1 — the Acta Diurna is a blank slate in 3D; its record lives in the HTML dossier

- **Evidence.** `ImperiumWorld3DView.tsx:4108–4109` comment "the mesh itself is static"; `:4133–4152` face = ink box
  `1.9×1.08×0.04` + six fixed brass rules `[1.56, 1.34, 1.5, 1.22, 0.98, 1.4]`, no texture; the four live lines
  render only in HTML `:9238–9275` (`world3d-acta-diurna`, `acta-diurna-line-0..3`).
  `docs/screenshots/acta-diurna-live.png`, taken by `tests/e2e/acta-diurna.mjs:404–405` after
  `selectEntity('entity_acta_diurna')` + 900 ms camera settle: labels "ACTA DIURNA", "CIVIC POST II",
  "VETERAN CITIZEN" overlap across the top, a giant "LIBITINARIUS — Undertaker of the Marble" plate fills the bottom,
  and the slab's reading face is not legible.
- **Impact.** The record Wave 90 promised "on the street" is still read only after clicking into a 2D dossier. A
  player who walks past learns nothing from the board itself; the 3D box adds a prop and a label, not a story. The
  documented proof does not actually show the board.
- **Fix.** `W2-LORE-91-01` below.

### F-02 · P1 — the "nonlethal" trial plays the lethal show's finisher

- **Evidence.** `CombatArena3D.tsx:1892–1913`: on any `defeat` event, when `combat.spectacle` and not
  reduced-motion/software-GL, `setFinisherBanner(true)` → `MORS` banner at `:6443–6458`; no `isArenaTrial` guard.
  `arenaShow.ts:797` sets `spectacle: true` for the show; the trial is an arena show (`App.tsx:1259–1261`).
  `arenaBarker.ts:182–197` `kill`/`finisher` pools: "The sand has taken its due — {target} will not rise.", "And
  there it ends — one more name for the Libitinarius.", "MORS! {target} was finished — the mob will quote this for
  cycles." `deriveBoutBeats` emits them on every `defeat`; its only mission-type use is the card key at `:304`.
- **Impact.** Inside a "NONLETHAL TRIAL" whose verdict says "spare their blood", the first fall flashes the lethal
  `MORS` banner and tells the tiers the fighter "will not rise" and the Libitinarius has a new name — while the
  engine creates no remains. The presentation contradicts the rule on the same screen.
- **Fix.** Gate the finisher hold, banner and `kill`/`finisher` pools behind `combat.missionType !== 'arena_trial'`;
  add a nonlethal `downed` pool ("goes to a knee", "the thumb will say what he keeps"). Runner-up `W2-LORE-91-02`.

### F-03 · P2 — the trial addresses a Civis Aspirans as the throne and names the wrong exit

- **Evidence.** `CombatArena3D.tsx:4334–4338`: `spectacleImperatorPresent = Boolean(combat.arenaShow) || …` — always
  true in the trial; `:5115` prints "IMPERATOR PRESENT · NONLETHAL TRIAL · NO PURSE · NO XP" on a `Civis Aspirans`
  screen (see `arena-trial-prompt-live.png` top-left). `arenaBarker.ts:86, 242–246`: `card_close` is always speaker
  `imperator` ("The Imperator lifts two fingers. The card is closed."). `CombatArena3D.tsx:6866–6878`: verdict CTA
  "The Crowd Roars — Return to the Arena", while `:6727` says "back to the inquiry docket", `App.tsx:1245–1246`
  says the trial goes back to the world at the inquiry prompt, and the top-bar twin reads "Finish the Rite"
  (`:5270`).
- **Impact.** A first-time applicant is addressed as the throne that is judging him, and the exit names a
  destination the trial does not go to. Both are copies inherited from the lethal show.
- **Fix.** Trial presence word ("THE HOUSE IS CALLED", not Imperator); trial `card_close` speaker `praeco`; for
  `isArenaTrial` the CTA reads "Return to the Inquiry Docket".

### F-04 · P2 — fourth-wall footer and a header that claims a dawn it never checks

- **Evidence.** `ImperiumWorld3DView.tsx:9270–9273`: "The crier posts only what the city already records — its
  temper, its war, its newest act and the dispatch that still waits. The board writes nothing." Same production
  voice at `:9447` ("This board writes nothing."). Header at `:9246` is hard-coded "Acta Diurna · Posted this cycle"
  while `actaDiurna.ts:230–234` prints the entry's own `cycle`; `acta-diurna-dossier.png` shows "POSTED THIS CYCLE"
  over "The newest act of the chronicle, cycle 37" with the HUD at `CYC 1`.
- **Impact.** The one place the board speaks stops being a voice to explain its read model; a play tester reads a
  code comment inside the fiction. The freshness stamp claims a dawn the board never checks.
- **Fix.** Diegetic footer ("By order of the state criers."); stamp the real cycle from the entry:
  `Acta Diurna · Cycle 37` (fallback `current cycle`).

### F-05 · P2 — the humiliation register is a modern nursery gag in a grave Roman world

- **Evidence.** `arenaHumiliation.ts:25` crowdLine "Suck on that, champion!"; `:38` "Infancy is decided by the thumbs
  now."; `arenaBarker.ts:233, 237–238` "A pacifier and a pram!", "behold the nursery of champions!", "only a legend
  in a diaper."; `arena-humiliation-strike-settled-live.png`: headline "HUMILIATION", subline "PACIFIER SCEPTRE ·
  DIAPER OF SHAME · RUBBER CHICKEN", quote "Suck on that, champion!"; `arena-trial-humiliation-live.png`: kicker
  "A PRAM FOR THE FALLEN", quote "Back to the nursery, little lion!"
- **Impact.** The arena's gravity ("IMPERIAL JUDGMENT / FATALITY", Libitinarius ledgers, "MORS") flips to pantomime
  in the same frame. "Diaper", "suck on that", a rubber chicken and a line of prop names read as a modern comedy set,
  so the mockery stops being Roman humiliation and the world stops being one place.
- **Fix.** Keep the props (the mockery is the point); rewrite the taunts and the praeco's laughter lines in the
  game's grave register — mock sceptre, the swaddling of the fallen, a praeco formula — and drop the modern slang.

### F-06 · P2 — the ascetic's vow is a ledger button the city never sees

- **Evidence.** `HouseholdHubPanel.tsx:857–858` "Three consecutive cycles earn the Codex label Ascetic and a one-time
  civic stipend (25 DA · +2 ethics) — a fourth cycle pays no second stipend."; `:876–879` buttons "Vow of Alms ·
  30 DA → +8 Auctoritas". `asceticEngine.ts:1–11` says the loop is read only by the Codex label and the one-time
  stipend; grep for `ascetic` in `ImperiumWorld3DView.tsx` → 0.
- **Impact.** The ascetic's vow lives only in a 2D ledger panel and explains its own reward table like a changelog.
  A city with an Aetherium and a Flamen never sees a cold lamp, an empty cup or a closed purse.
- **Fix.** Third-tier, not this wave's W2: one 3D tell reusing `asceticVow.lastCycle` (a cold lamp on the Aetherium
  step for the cycle of the Vigil), and trim the panel gloss to in-world lines.

## Wave-2 task

### W2-LORE-91-01 — "The Acta wears its ink": give the Forum board a live, readable face

**Goal.** Replace the board's six fixed brass rules with a live inscription drawn from the existing four-line read
model, and let the face re-ink when that record changes. The beat, five seconds: the player turns from the Veteran
to the slab; three lines sit in warm gold on the verdigris-bronze face — the newest act, the war footing, the
dispatch still waiting. The moment a verdict, an act or a new cycle changes the record, the face wipes clean left to
right and re-etches itself with a wet-brass shine, and the Veteran's crier line speaks the new line. No new panel,
no new currency, no new state: the board becomes the one place in the city where the player can read the record
without opening a dossier. This is the "city reads back" claim finished in 3D, built on Wave 90's own read model.

**Files.**

- `src/game/actaDiurna.ts` — add `actaDiurnaInscription(campaign): { key: string; lines: readonly string[] }`, pure
  and deterministic, reusing `actaDiurnaBoard`. Three face lines: (1) `CYCLE <n> — “<headline>”`, headline clipped
  at a word boundary to a face-size max (export `ACTA_FACE_LINE_MAX`, ~52); (2) war footing short form
  (`N powers stand in Hostile War` → `HOSTILE WAR · N POWERS`; `PAX` when none); (3) the pending dispatch
  (`UNANSWERED — “<title>” — <actorName>`) or `No dispatch waits upon the city’s answer.` `key` is the joined
  lines, so equal text means no redraw.
- `src/components/ImperiumWorld3DView.tsx:4108–4176` — keep the slab/rails/eagle; replace `actaFace`'s ink box + the
  `actaRuleWidths` loop with a `CanvasTexture` (≈512×288, ink `#211a14`, gold `#F5DBA0`, same palette as the dossier
  lines) on the face material, disposed when replaced; redraw when `key` changes; a brief emissive lift on change
  (skipped under reduced motion). Reuse the existing image-mapped surface route from the Wave-5 Basilica work; no
  new GLB, no new asset file.
- `src/components/ImperiumWorld3DView.tsx:9246–9273` — the F-04 copy fixes (cycle stamp from the entry; diegetic
  footer without "The board writes nothing.").
- `src/game/actaDiurna.test.ts` — new cases; `tests/e2e/acta-diurna.mjs` — the board shot becomes a real board shot;
  `docs/civic-life-and-quarter.md` Wave 90 Acta section — one line: the face is live.

**Acceptance.**

1. `npx tsx --test src/game/actaDiurna.test.ts` passes; new tests: `actaDiurnaInscription` is deterministic, never
   prints `undefined`/`null`, each line ≤ `ACTA_FACE_LINE_MAX`, falls back cleanly with no chronicle and no
   dispatch, and `key` changes iff a line changes; `actaDiurnaBoard` and `actaDiurnaCrierLine` are byte-identical to
   today (no line of the four or the crier is reworded).
2. `node tests/e2e/acta-diurna.mjs` (or the focused runner, per its own usage) exits 0. After
   `selectEntity('entity_acta_diurna')` the re-shot `docs/screenshots/acta-diurna-live.png` shows the inscription
   legible at 1440×900 — a reviewer can read the cycle and the war line in the board's face — and the same frame has
   **zero overlapping venue-label boxes** using the overlap metric already in `tests/e2e/world-label-legibility.mjs`;
   the board is the framed subject, not a wall behind it. In the seeded save the dossier header prints the entry's
   cycle (37), never "Posted this cycle".
3. Unchanged: 45 pickables, `EXPECTED_PICKABLES = 45`, no new save field, no new file under `public/` or
   `docs/blender`; `src/game/arenaTrial.test.ts` and the trial ledger still pass.
4. `npm run lint` and `npm run build` clean; `git diff --check` clean.

**Out of scope.** No new pickable, GLB, audio, image-gen asset, sidebar or dashboard; do not touch the four dossier
lines, the crier line, `cityChronicle.ts`, or the trial/ascetic code; do not re-stage the arena or the "LIBITINARIUS"
plate scale beyond what the zero-overlap check forces; no new save field.

**Runner-up (take in the same wave if there is capacity).** `W2-LORE-91-02 — The Thumb without the MORS`: in
`arenaBarker.ts` and `CombatArena3D.tsx`, for `combat.missionType === 'arena_trial'` only — suppress the finisher hold
and `MORS` banner (`:1892–1913`, `:6443–6458`); replace `kill`/`finisher` beats with a new nonlethal `downed` pool
that never says "will not rise", "Libitinarius" or "MORS"; give `card_close` a `praeco` voice and a trial header
word other than "IMPERATOR PRESENT" (`:4334–4338`, `:5115`); make the verdict CTA "Return to the Inquiry Docket" for
the trial (`:6866–6878`). Acceptance: `arenaBarker.test.ts` new case — a trial defeat feed contains no
`kill`/`finisher`, no `/MORS|Libitinarius|will not rise/`, and no `imperator` speaker, while a gladiator-games feed
still does; an `arenaTrial.test.ts` source contract asserts the finisher hook is gated on
`missionType !== 'arena_trial'`; the existing `tests/e2e/arena-trial.mjs` still exits 0 (its screenshots run under
SwiftShader, which skips the banner, so the proof is the unit/source contract, not a shot). Low risk, high coherence
return.

## Confidence

- **High** for F-01 (source + the committed capture), F-02 (call chain read: `arenaShow.ts:797` `spectacle: true` →
  `CombatArena3D.tsx:1892` `if (!combat.spectacle) return` → `setFinisherBanner(true)` → `MORS` at `:6457`;
  `arenaBarker.ts` has no trial branch), F-03, F-04, F-06.
- **Medium** for the exact reading of `acta-diurna-live.png` (one frame after a 900 ms camera glide — the collision
  is plain in the image, but I did not measure label boxes or watch the motion) and for F-05, which is a register
  judgement rather than a defect. F-01's P1 stands on the static mesh + HTML-only text alone; the screenshot only
  makes it hurt.
- **Unverified / not checked:**
  - No tests, lint, build, E2E or browser run by this seat; nothing here is a measured pass or fail. The 2,544-pass
    figure in the plan was not reproduced.
  - I did not play a trial. The `MORS` banner path is inferred from source; the hold is skipped under reduced motion
    and software-GL (`CombatArena3D.tsx:1897–1902`), so the committed SwiftShader screenshots could not have shown
    it and I did not see it fire on a real GPU.
  - The trial's launcher-to-`createArenaShow` path (`App.tsx:1259–1261` → `launchCombatMission(..., 'arena_trial',
    ..., true)`) was followed by reading, not execution.
  - I did not open `src/game/asceticEngine.test.ts` or the creation-screen "Ascetic Jurist" card; the ascetic reading
    is from the engine header + the Household Hub panel only. Any Wave-89 UI beyond that panel is unseen.
  - `tests/e2e/arena-trial.mjs`, `tests/e2e/world-label-legibility.mjs` and `src/game/arenaBarker.test.ts` were read
    via grep/counts, not in full. The zero-overlap metric named in Acceptance is assumed reusable as-is.
  - Sibling seats' Wave 91 reports were still being written while I read; only `00-wave-plan.md` and the head of
    `10-deepseek-harness.md` were read for format.
  - If the lead considers a static prop face acceptable for the Acta Diurna, F-01 drops to P2 and the F-04 copy
    fixes still stand on their own. The `W2-LORE-91-01` numbers (face line max, canvas size) are proposals, not
    fixtures.

Only file written is this report. No app/tests/git changes.
