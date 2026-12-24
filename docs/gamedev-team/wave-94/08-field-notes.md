# Wave 94 — 08 field notes: the sand is alive; the first ten minutes still end in a form

**Seat:** field-critic · **Task:** task-42 · **Tree:** HEAD `a53b784` + uncommitted Wave-94 edits, read at 03:06–03:11 CET · **Writes:** this report only.
**Method:** read-only inspection of current bytes and stored 1440×900 screenshots. No browser, no E2E, no test by this seat; git was read only for a final write-scope check (`git status --porcelain`). Every "measured" number below comes from the pixels of a named image or from a cited line.

## Verdict

**GO for the arena theatre; NO-GO for the claim that 3D is now the way through the game.** The last 3 minutes of a Mädchen First Blood are the best work in this wave: a staged title, a body that rises, coloured props, a crowd line, a rising bloodlust meter. The first civic minute is still a scrolled sidebar form, and the First Blood climax hands the player a dimmed modal reading **"XP GAINED +0"**.

- **Findings:** 8 total — 0 P0, 3 P1, 5 P2. None is a crash or a data-loss bug; all three P1s are "the player is not shown what the team actually built at the exact moment it matters".
- **Strongest signal (P1):** the emotional payoff of the Mädchen arc is computed, narrated and stored — and then rendered as the description of a different character standing elsewhere in the city (FC-01).
- **Second (P1):** the guided citizen CTA "Enter the Civic Quarter" deliberately scrolls the 3D canvas out of the viewport; an E2E test enforces that landing (FC-02). This is designed behaviour, not a regression, which is why it needs a design answer rather than a bugfix.
- **What is strong — keep:**
  - The verdict cinema: `docs/screenshots/arena-fatality-windup-live.png` (standing attacker, cut amber arc, fallen opponent, "THE THUMBS TURN DOWN / THE THRONE ANSWERS") and `docs/screenshots/arena-lastbreath-rise-live.png` (the condemned on one knee, cape flung, blood smear on the sand). The 3D reads as a staged event, not a stat tick.
  - The humiliation payoff: `docs/screenshots/arena-humiliation-strike-settled-live.png` — rubber chicken, pram, ball, fallen knight, crowd quote in pink. The prop comedy is legible without a legend.
  - The Mädchen bout header: `docs/screenshots/madchen-first-blood-show-live.png` carries "Ludi Unterkind — The Mädchen's First Blood", "Mädchen Bloodlust", "purse 60 DA · lethal card" in one line — the stakes are named on the stage.
  - The self-arranging camera and the fullscreen theatre: `docs/screenshots/living-atmosphere-immersive.png` shows the whole labelled quarter in free orbit; it is the proof that "the city is alive" can be a literal, readable image.
  - Accessible engineering exists: a reduced-motion branch for the finisher overlay (`src/components/CombatArena3D.tsx:5217`), `aria-live="assertive"` on the verdict overlay (`:5227`), plain-text reasons on disabled rows (`src/components/MadchenOperationsPanel.tsx:206–216`).

## Evidence inspected

**Reports (read, not re-verified):**
- `docs/gamedev-team/wave-94/00-synthesis.md` — four status fixes; lead-verified `npm run lint` 0, `npm test` 2,593/2,593, `npm run build` 0, `wave:check` PASS; 03:05 pivot to "livelier, 3D-first, more tests, fewer tests". The report itself says no browser/E2E for Wave-94 UI.
- `docs/gamedev-team/wave-92/00-synthesis.md` and `wave-92/04b-lastbreath-runtime.md` — First Blood truth, last-breath clips, the "rebuild before E2E" lesson (stale `dist` hides new data attributes).
- `docs/gamedev-team/wave-91/00-synthesis.md` — its cross-cutting theme 3 ("payoff must sit on the blow") is the ancestor of FC-01/FC-04: the contact is now on the blow, but the *report* of it still sits away from the blow.
- `docs/gamedev-team/wave-94/07-animation-qa.md` appeared at 03:10 while I was reading; I read its first section but none of my claims rest on it.
- `docs/gameplay-complete-guide.md` and `docs/civic-life-and-quarter.md` — section outline only, not line-level.

**Screenshots opened (all 1440×900, mtime 23–24 Dec):**
- `arena-show-clean-live.png` 02:24 — clean live house card (6 fighters, 12-button bar, two floating damage numbers).
- `arena-fatality-windup-live.png` 02:25; `arena-lastbreath-rise-live.png` 02:25 — verdict wind-up and the lift.
- `arena-humiliation-strike-settled-live.png` 02:29 — humiliation end-card over the fallen and props.
- `madchen-first-blood-show-live.png` 22:55; `madchen-first-blood-verdict-live.png` 22:51 — First Blood show and its terminal "MORS" frame.
- `madchen-operations-firstblood-live.png` 22:51 — the post-bout "Battle Won" modal.
- `onboarding-domus-guide-live.png` 00:52; `onboarding-domus-cta-landing-live.png` 00:52 — before/after the Domus guide CTA.
- `onboarding-civic-duty-landing-live.png` 00:52 — the citizen guide landing.
- `civic-role-panel-live.png` 20:44 — after the first duty is sealed, with the Civic Instruments panel in view.
- `arena-trial-coach-live.png` 00:13 — fullscreen nonlethal house card with trial controls.
- `domus-office-live.png` 00:17 — the 3D Investiture stage ("Legifer", two robed figures, dais, ornate floor).
- `living-atmosphere-immersive.png` 23:00 — full-quarter free-orbit view with labels and "44 Interactive 3D Characters & Landmarks Active".

**Source read (path:line; current bytes):**
- `src/components/BattleSummary.tsx:12–22` (props), `:39` (fullscreen dim), `:50–75` (the only custom block, `civic-role-reveal`), `:79` (XP tile).
- `src/App.tsx:983–996`, `:483–496`, `:433–449` (guide scrolling and the vetting spotlight), `:1046–1049` (new campaign lands in `world3d`), `:1916–1936` (return theatre), `:1982–1993` (`setBattleSummary` payload).
- `src/game/progressionGuide.ts:449–461` (Citizen guide), `:702–709` (Domus guide), `:856–866` (research objective), `:240–276` (stage access), `:925` (`sort` by done/priority).
- `src/components/CivicRolePanel.tsx:80–96`, `:143`; `src/components/ImperiumWorld3DView.tsx:10070–10095`, `:10210`, `:1199–1204`.
- `src/components/CivicInstrumentsPanel.tsx:131–139`, `:152–160`.
- `src/game/strategyEngine.ts:3902`, `:3910–3916`, `:3931–3969`, `:3969` (`markusBriefing: briefing`); `src/game/madchenOperations.ts:111`, `:124`.
- `src/components/CombatArena3D.tsx:424` (preset list), `:4530–4535`, `:5214–5228`, `:5231–5268`, `:5293–5318`, `:5329–5348`, `:5355–5475`, `:6299–6327`.
- `src/components/PolityView.tsx:4792`, `:6305`.
- `tests/e2e/onboarding-codex-handoff.mjs:1–15`, `:223`, `:330–365`.

**Commands (all read-only; therefore no exit-code claims beyond "output was returned"):** `ls -la docs/screenshots/…`, `ls -la docs/gamedev-team/wave-94/`, `grep -rn`, `sed -n`, `awk` over the files above, `wc -l`/`grep -c` for counts, and `read_image` for the fourteen PNGs, then `wc -l`, `grep` on this report and `git status --porcelain` to confirm the write scope. No `npm`, no `node`, no browser launch, no git write.

## Findings

**FC-01 · P1 · First Blood ends in a generic "+0 XP" modal; its actual story is a description on Markus's 3D card**
- **Evidence:** `docs/screenshots/madchen-operations-firstblood-live.png` (22:51) shows `VICTORIA / BATTLE WON`, `XP GAINED +0`, `DENARII +128`, `Level 1 → 1`, `Skill Points +0`, `Action Points 2`. `src/components/BattleSummary.tsx:12–22` has props only for victory, xp, denarii, level, skill points, AP and an optional `roleReveal`; no spectacle, verdict, First Blood or bloodlust field. `src/App.tsx:1984` computes `xpEarned: next.xp - campaign.xp`; the Mädchen win pays the *heir* via `grantFighterXp(next, 'child', heirKey, ARENA_XP_WIN)` (`src/game/strategyEngine.ts:3902`), so the campaign delta is 0 and the `+0` is literally correct — and dramatically wrong.
- **Where the story went:** the rich text ("First Blood is sealed against the male Unterkind", "n/4 bloods sealed", the next rite's requirements) is built at `src/game/strategyEngine.ts:3931–3969` and returned as `markusBriefing` (`:3969`). The only place that string is rendered is the description of the 3D entity "Chancellor Markus Vellus" at `src/components/ImperiumWorld3DView.tsx:1199–1204`. A Polity-launched bout returns to the arena tab (`src/App.tsx:1929–1936`); the Mädchen ladder lives in Domus → Lineage (`src/components/PolityView.tsx:4792`) while the launch button sits in the arena tab (`:6305`).
- **Impact:** the first "my daughter drew first blood" beat — the emotional payload of the whole Dynasty pillar — reads as an empty XP tile. To find out what happened the player must click a different character in the 3D city, or switch tabs to the ledger they advanced.
- **Fix:** add an optional, typed `spectacleAftermath` to `BattleSummaryProps` (verdict, `firstBloodSealed`, ladder `n/4`, heir XP/level delta, bloodlust, next rite) and have `handleConcludeCombat` populate it from a small result object the engine already has the data for. Render it as the hero block and make Continue offer "Open her Mädchen card" (Domus → Lineage). Acceptance: E2E on a First-Blood win asserts the summary text contains "First Blood sealed", shows the heir's XP gain, never shows a bare "XP Gained +0" tile, and Continue lands on the Mädchen ladder.

**FC-02 · P1 · "Enter the Civic Quarter" scrolls the 3D canvas out of view and lands on a duty form**
- **Evidence:** the Citizen guide's first return is `title: 'Walk the Civic Quarter as ${role.name}'`, `cta: 'Enter the Civic Quarter'`, `theater: 'world3d'`, `anchor: 'civic-role-panel'`, `focusDutyId: nextReadyCivicDutyId(campaign)` (`src/game/progressionGuide.ts:449–461`). The click handler sets `world3d`, calls `spotlightWorld3D()`, then immediately `scrollGuideAnchor(objective.anchor)` (`src/App.tsx:991–994`); that helper calls `scrollIntoView({ behavior:'smooth', block:'center' })` (`:483–496`), and the panel itself re-focuses the first duty with `scrollIntoView({ block:'center' })` (`src/components/CivicRolePanel.tsx:93`). The panel sits below the world canvas inside the same view (`src/components/ImperiumWorld3DView.tsx:10210`).
- **Pixels:** `docs/screenshots/onboarding-civic-duty-landing-live.png` (00:52, after the CTA) contains no 3D at all — a clipped slab at the top, then `CIVIC ROLE · HELP`, `CITIZEN`, the water-rota card and two choice rows filling the 1440×900 frame. The test pins this on purpose: it requires the panel, the start button and the decision block to be fully inside the viewport before it writes that screenshot (`tests/e2e/onboarding-codex-handoff.mjs:330–360`, capture at `:365`; its own header at `:12–15` calls this the fix for "landing on a banner above a 3D canvas with the docket far below the fold"). It is a deliberate trade, not a regression.
- **Impact:** the first click of the citizen stage removes the world the wave says is the main surface. The player learns "civic duty = scroll through a form".
- **Fix:** keep the canvas mounted, visible and unobstructed: scroll `world3d-view` to the top (`block:'start'`) and dock the focused duty as an overlay on the lower part of the canvas (or open the post's in-world card with the two choices as its action buttons). Acceptance: after the CTA at 1440×900 the live canvas occupies ≥45% of viewport height and both choice buttons are visible without scrolling; update the `inView` assertion to measure the canvas plus the choices, and regenerate the landing image.

**FC-03 · P1 · The arena bar has 12 equally weighted buttons, and 5 of 6 fighter names are clipped at 1440×900**
- **Evidence:** `docs/screenshots/arena-show-clean-live.png` — top bar reads `ACTION CLOSE IMPERATOR CROWD TOP CINEMATIC EXIT FULL SCREEN BETS HUMILIATIONS SCHEMES PAUSE 2×` (12 buttons + "SPECTACLE · LIVE"). The fighter rail shows `VALERIUS ...`, `BRUTUS (M...`, `MURMILLO ...`, `RETIARIUS ...`, `CASPIAN AR...`; only `SENTINEL-IV` fits. All six sub-lines are clipped (`Gladius & S...`, `Fangs & Bard...`). In the trial state the bar grows to 14 by adding "BACK THE HOUSE — 25 DA" and "SKIP TRIAL" (`docs/screenshots/arena-trial-coach-live.png`); in the terminal state it adds "VERDICT" and "RETURN TO ARENA" (`docs/screenshots/madchen-first-blood-verdict-live.png`).
- **Source:** `src/components/CombatArena3D.tsx:424` is the preset list (`action`, `close`, `imperator`, `crowd`, `top`, `cinematic`), header block `:5355–5475`, trial controls `:5293–5318`, verdict/return `:5424–5450`. Rail names carry `truncate` at `:6299`, epithets at `:6308`, weapon label at `:6321`, wound line at `:6327`; typography is 11px names and 9px meta.
- **Impact:** at the moment the crowd roars the player has twelve identical 10px targets; the one decisive control (Verdict) does not stand out, "CLOSE" beside "EXIT FULL SCREEN" is ambiguous, and the house card cannot be read. This is the P1 that costs the *arena* itself its clarity.
- **Fix:** one primary action per state (Verdict in terminal, Pause otherwise); fold the six camera presets behind a single Camera menu; fold BETS/HUMILIATIONS/SCHEMES behind one Spectate drawer; give the rail two-line names or more width; floor names at 12px and meta at 11px. Acceptance: ≤5 controls in the top bar at 1440×900, zero clipped fighter names in `arena-show-clean-live.png` after regeneration, the verdict control visually primary (color/weight), plus a screenshot of the terminal state.

**FC-04 · P2 · The bloodlust meter previews "+10" but still says "First blood awaits" on the MORS frame**
- **Evidence:** `docs/screenshots/madchen-first-blood-verdict-live.png` — the victim card reads `UNTERKIN... 0/52 FALLEN`, the centre says `MORS`, and the top right reads `Mädchen Bloodlust` / `Cold · 10/100` / `FIRST BLOOD AWAITS`. `src/components/CombatArena3D.tsx:4530–4535` adds `+10` per fallen enemy as a preview (`madchenFallenEnemies * 10`), while `:5346–5348` chooses the bottom line from `madchenMeterHeir.madchen.firstBloodCycle` — undefined until settlement writes it (`src/game/strategyEngine.ts:3910–3916` → `src/game/madchenOperations.ts:111`, `:124`).
- **Impact:** at the single most important frame of the arc the HUD contradicts the theatre: the meter already reacts to the fallen body, the caption denies the blood is sealed. It resolves after Return, so it is a moment of dissonance, not lost state.
- **Fix:** derive the caption from the same terminal predicate (`firstBloodEligible`-equivalent: unterkind_practice + male Unterkind + `spectacleVerdict === 'slay'`) and show "First blood sealed" / "First blood · cycle N" during the terminal phase; keep the write in settlement so the ledger stays idempotent. Acceptance: E2E in the First-Blood verdict state asserts the line does not match `/first blood awaits/i` after MORS, and a unit test keeps the one-time write.

**FC-05 · P2 · "Open Civic Instruments" is a dead-end CTA for a Citizen**
- **Evidence:** `src/game/progressionGuide.ts:856–866` — the `first_research` objective, when `!researchInstrument`, keeps cta `'Open Civic Instruments'` (`:861`) and anchor `'civic-instruments'` (`:863`) while its own detail says "Hold an Archivist office — … — then open the Officina Scientiae". `src/components/CivicInstrumentsPanel.tsx:136` renders the badge "No instrument for this role"; the three cards are the locked Archivist / Envoy / Steward instruments. `docs/screenshots/civic-role-panel-live.png` shows exactly that: `NO INSTRUMENT FOR THIS ROLE` above three cards that each read "Unlocks with the … role". The objective passes `canAccessObjective` (world3d is open to Citizens; `src/game/progressionGuide.ts:240–276`) and is shown in the milestone slice (`src/components/CampaignObjectivesPanel.tsx:37`).
- **Impact:** a visible objective points at a panel in which a Citizen can press nothing; the real next step (Polity → Offices) is elsewhere. The CTA costs a scroll and returns no affordance.
- **Fix:** for a role without an instrument, make the CTA "See the offices that unlock research" and route it to Polity → Offices, or keep this objective out of the Citizen milestone slice until an instrument-bearing office is held. Acceptance: a Citizen can click every visible objective CTA and land on at least one enabled control (extend `onboarding-codex-handoff` case B with a click-through).

**FC-06 · P2 · The Domus/Mädchen onboarding beat leaves 3D for a 2D contract page**
- **Evidence:** `docs/screenshots/onboarding-domus-guide-live.png` (00:52) — guide strip "NEXT STEP · SEND HER TO THE ATLANTIS MÄDCHEN … OPEN HER HEIR CARD" above the full-width 3D city. One click later, `docs/screenshots/onboarding-domus-cta-landing-live.png` (00:52) is the 2D Polity → Domus & Lineage tab: art plates, the "Amelia Corvus [Heres Designatus]" panel with eight buttons, and a chat box; no 3D remains. `src/game/progressionGuide.ts:702–709` returns `theater: 'polity'`, `politySubTab: 'lineage'`, anchor `'domus-heir-card'`; `tests/e2e/onboarding-codex-handoff.mjs:223` records the intent ("The CTA switches to Polity → lineage and scrolls the heir card into view"). A 3D stage for Domus moments already exists and is used: `docs/screenshots/domus-office-live.png`.
- **Impact:** the household pillar — the one with a bespoke First Blood 3D show and a 3D investiture — is introduced as a spreadsheet of buttons. For the audience that came for the city, this is the least cinematic click in the onboarding.
- **Fix:** open the heir as an in-world dossier on the 3D stage (reuse the existing entity-card / `CharacterStage3D` / `DomusCeremony3D` curtain) with "Send her to the Atlantis Mädchen" as its primary action; keep the lineage tab as the fallback. Acceptance: the guided Domus CTA shows the heir's 3D figure or stage with the camp button visible, and a screenshot at 1440×900.

**FC-07 · P2 · The finisher typography takes the frame the props and poses were built for**
- **Evidence:** `docs/screenshots/arena-humiliation-strike-settled-live.png` — the text stack runs from roughly y≈84 to y≈367 on a 900px frame (about a third of the image): `THE CAP AND BELLS`, a gradient `HUMILIATION` wordmark, `CAP AND BELLS · RUBBER CHICKEN · PRAM OF THE FALLEN`, the duel line, and the crowd quote. The props sit below it and are partly dwarfed. Source: the overlay is `fixed inset-0 z-[1300]` with a radial dim (`src/components/CombatArena3D.tsx:5221–5228`), anchored at `top-[8vh]` (`:5231`), the word scales to `clamp(48px, 9.6vw, 156px)` (`:5249`), then props/duel/crowd lines (`:5262–5268`) stay for the clip.
- **Impact:** the rubber chicken, pram and fallen knights are the joke; the title wall competes with them for the same pixels and the settled frame never lets the stage breathe alone. The beat is legible but text-dominant.
- **Fix:** keep the slam for ~1.2 s, then shrink the word to a corner strap or letterbox bar and leave the arena/props uncovered for the remainder; keep the four lines as an end-card/bottom sheet. Respect the existing reduced-motion branch (`:5217`). Acceptance: a "settled" E2E capture at ≥1.6 s after the strike where the props and both bodies are unobstructed and the wordmark occupies ≤15% of the frame width.

**FC-08 · P2 · The stored Mädchen screenshots and the current HUD disagree on the bloodlust scale**
- **Evidence:** `docs/screenshots/madchen-first-blood-show-live.png` (22:55) reads `Cold · 0/180`; current `src/components/CombatArena3D.tsx:5341` renders `{label} · {value}/100` and caps at 100 (`:4531–4535`). The screenshot also shows `FIRST BLOOD AWAITS` at 0/180 on a "Lethal card", while the eligibility rule now requires the male Unterkind (`src/game/strategyEngine.ts:3912–3914`).
- **Impact:** Wave-94's proof set is mixed-vintage. A reviewer cannot tell whether a mismatch is a bug or a stale image; the wave already learned this lesson with `dist` in `wave-92/04b-lastbreath-runtime.md`. The 00:52 civic and 02:24–02:29 arena shots are the current generation; the 22:51–22:55 Mädchen shots predate edits.
- **Fix:** regenerate the arena, trial and Mädchen screenshots from one post-Wave-94 build in a single scripted pass, record the build SHA (and, if cheap, the capture time) in the adjacent proof JSON/paths, and state the vintage in the synthesis. Acceptance: no HUD string in `docs/screenshots/arena-*.png` or `madchen-*.png` contradicts the source after regeneration.

## Wave-2 task

**W2-FIRSTBLOOD-AFTERMATH-01 — "Seal First Blood on the sand: real result card, honest meter, return to the ladder"**
- **Why this one:** it closes the two highest-value First Blood defects (FC-01 and FC-04) in one data path, touches no balance numbers, is small enough for one owner and one review round, and converts the wave's best 3D moment into a player-visible outcome instead of a `+0 XP` tile.
- **Goal:** after a Mädchen Unterkind bout settles, the next screen states verdict, whether First Blood sealed, heir XP gained, the bloodlust change and the `n/4` ladder position; Continue leads to the Mädchen card; the in-arena HUD no longer says "First blood awaits" once a male Unterkind is fallen under a MORS verdict.
- **Files (expected, ~4–6):** `src/components/BattleSummary.tsx`; `src/App.tsx` (`handleConcludeCombat` payload, ~:1982–1993, and the return theatre at ~:1929–1936); `src/game/strategyEngine.ts` (expose a compact result object beside `markusBriefing`; no change to the `firstBloodEligible` rule at :3912–3914); `src/components/CombatArena3D.tsx` (caption derivation at :5346–5348 from the existing computed values at :4530–4535); `tests/e2e/madchen-arena-gameplay.mjs`; one focused unit test in `src/game/` for the result object / one-time write.
- **Acceptance:**
  1. A Polity-launched First Blood win shows the verdict and "First Blood sealed", the heir's XP delta (non-zero) and the ladder position; the standalone `XP Gained` tile is not `+0` for this path.
  2. Continue offers/lands on the Mädchen ladder (Domus → Lineage) rather than the arena tab; the Markus 3D description still carries the narrative line (no regression).
  3. In the terminal phase after MORS on a male Unterkind, the meter caption never matches `/first blood awaits/i`; before the verdict it still does.
  4. `npm run lint`, the focused unit test, and `node tests/e2e/madchen-arena-gameplay.mjs` pass against a fresh build; a new 1440×900 screenshot such as `docs/screenshots/madchen-firstblood-aftermath-live.png` is added to the report.
  5. Settlement amounts and gating are unchanged: +128 DA in the captured bout, First Blood only for `unterkind_practice` vs a male Unterkind, one-time write kept.
- **Out of scope:** arena header redesign (FC-03), onboarding scroll (FC-02), Domus landing stage (FC-06), finisher overlay layout (FC-07), screenshot regeneration beyond the new aftermath shot (FC-08), any balance or bloodlust tuning.
- **Estimate:** one focused owner-day plus one review round; risk is low (presentation + payload), the one trap is double-counting the XP delta (the heir XP is not `next.xp`).
- **Rollback:** additive presentation and a derived payload only — no save-schema, settlement-amount or engine-state change. Reverting the change restores the previous generic summary and caption mid-campaign with no migration.
- **Runner-up — W2-CIVIC-POST-IN-WORLD-01:** "Keep the live 3D canvas visible when the guide lands on a civic post". Same shape, smaller: change `scrollGuideAnchor` / `CivicRolePanel` focusing so the canvas stays in view, dock the duty choices; update `tests/e2e/onboarding-codex-handoff.mjs:330–360` and regenerate `onboarding-civic-duty-landing-live.png`. Take this first if the team wants the onboarding story rather than the First Blood story this wave.

## Confidence

- **High (code + matching screenshot agree):** FC-01, FC-02, FC-03, FC-04, FC-06, FC-07. Each rests on at least one current line range and one stored image; I quote the exact pixels I saw.
- **Medium (code path only, no click-through):** FC-05 — the objective is stage-visible and routes to a panel that reads "No instrument for this role"; I did not click it live, so I cannot say how soon a fresh Citizen sees it in the four-row milestone slice.
- **Medium (process observation):** FC-08 — the mismatch between `/180` in the image and `/100` in the source is a fact; whether current screenshots were meant to be the Wave-94 proof set is an inference from their mtimes and the synthesis.
- **Design judgement, not a bug:** the "should" in FC-02, FC-06 and FC-07 is mine. FC-02 and FC-06 conflict with an explicit E2E that encodes the opposite intent; a change there is a product decision for the lead, not a patch to slip in.
- **Unverified — do not cite as checked by me:**
  - No browser, no CDP, no E2E, no `npm test`, no `npm run lint`, no `npm run build`, no `wave:check` from this seat. All green numbers above are quoted from other seats' reports and were not re-run.
  - No live timing measured: I did not see the finisher clip, the title slam or the interim between Verdict and Return play. FC-07's "stays for the clip" is read from `fatalityCine` remaining set (`:5221`) and the captured "settled" frame, not from a frame trace.
  - Whether the "First blood awaits" line is on screen during the whole terminal phase or only after the verdict is submitted: one screenshot plus code paths; no state trace.
  - Only 1440×900 exists in the images I opened. Narrower widths, mobile, text zoom and contrast ratios were not measured; the 9px meta and 10px buttons in FC-03 are the most likely to break there.
  - No hardware-GPU, Safari or Firefox run (the same gap Wave-92 04b names). Performance of the 3D city on low-end hardware is unknown.
  - The wave-94 reports `05-animation-arts.md` and `06-arena-animation.md` were not on disk when I listed the directory at 03:10; `07-animation-qa.md` arrived at 03:10 and I only read its opening; I did not review their claims.
  - Screenshot mtimes are filesystem times, not build provenance; the `/180` to `/100` drift is the only mismatch I detected by eye, not an exhaustive audit.

*Only file written is this report. No app, test, other doc, or git changes; no commit.*
