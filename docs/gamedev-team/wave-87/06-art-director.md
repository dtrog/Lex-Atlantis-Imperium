# Wave 87 — Art Director Review

## Verdict

**Conditional pass — B.** The house style still holds at skyline scale — ink-black towers with red
cones under the annular eclipse, a cyan caustic bay, gold-on-ink plate type — and the new verdict
theatre is the most cinematic staging in the build: a 3D crowd, 3D props, a cream serif decree,
long 3D shadows. It is not yet "graphically stunning" at the moment the player arrives.

**Does it read as ink-woodcut cyberpunk?** Yes in the skyline, the arena stone and the wind-up
cards. No in two loud places: (a) the first frame of the 3D Imperium is a 22-control, 2D control
panel — 483 px of a 1440×1260 top-page clip sits above the canvas
(`src/components/ImperiumWorld3DView.tsx:8488-8574`); (b) the loudest new word, `HUMILIATION`, is a
four-stop pink→violet text gradient with a 32 px magenta glow and the build's first full-screen
vignette (`src/components/CombatArena3D.tsx:4946-4976`), against the written rule "no screen wash,
vignette or crosshatch" (`docs/civic-art-direction.md:26`). Close-ups remain stock mannequins with
blank pale heads (`src/components/DomusCeremony3D.tsx:266-288`).

**Single highest-impact direction upgrade — let the 3D city own its first frame (W2-FIRST-FRAME-01).**
On a 1440×900 window the 80 vh stage (720 px) starts 483 px down the top-page clip, leaving 417 px
(46.3 %) of live 3D in view. Collapse the h2 paragraph, the 16-landmark grid, the 5 office chips
and the camera toggle into one `Travel ▾` disclosure; move the camera toggle into the in-canvas
control cluster; drop the 4-line instruction paragraph from the header. Then the best frame in this
set — the clean, chrome-free [immersive view](../../screenshots/living-atmosphere-immersive.png) —
becomes the opening frame instead of a reward for finding F.

| Capture | Read |
| --- | --- |
| [world-war-footing](../../screenshots/world-war-footing-live.png) | skyline & palette hold; composition is a menu |
| [arena-humiliation-strike](../../screenshots/arena-humiliation-strike-live.png) | 3D prop staging strong; the word is off-style |
| [madchen first verdict](../../screenshots/madchen-rites-first-verdict-live.png) | wind-up card strong; cast & cyan robe |
| [madchen first blood](../../screenshots/madchen-rites-first-blood-live.png) | arena at its best; header cards clip the cast |
| [domus office](../../screenshots/domus-office-live.png) | warm staging; stock heads |
| [chancery veil](../../screenshots/chancery-veil-live.png) | a Council page, not the world |
| [immersive](../../screenshots/living-atmosphere-immersive.png) | the frame to protect — 44 pickables, no chrome |

## Evidence inspected

**Screenshots opened with `read_image`** — the six newest arena/world captures at review time
(21:39–21:47) plus three comparisons:

| File | px | What I looked at |
| --- | ---: | --- |
| [arena-humiliation-strike-live.png](../../screenshots/arena-humiliation-strike-live.png) | 1440×900 | the `HUMILIATION` gradient, vignette, 3D props (sceptre, cap and bells, pram), crowd |
| [arena-humiliation-windup-live.png](../../screenshots/arena-humiliation-windup-live.png) | 1440×900 | cream decree "INFANCY IS DECIDED BY THE THUMBS NOW.", lion, 3D shadows |
| [madchen-rites-first-verdict-live.png](../../screenshots/madchen-rites-first-verdict-live.png) | 1440×900 | "THE HALO ANSWERS" card, two fighters, cyan-lit robe |
| [madchen-rites-first-blood-live.png](../../screenshots/madchen-rites-first-blood-live.png) | 1440×900 | show-bill header, two fighter cards, arena mid-fight |
| [world-war-footing-live.png](../../screenshots/world-war-footing-live.png) | 1440×1260 | first-frame chrome, canvas boundary, labels, overview |
| [chancery-veil-live.png](../../screenshots/chancery-veil-live.png) | 1440×900 | Council page, `h-44` rival-leaders plate, "Nomen Indictum" |
| [domus-office-live.png](../../screenshots/domus-office-live.png) | 1440×900 | investiture rigs, gold ring, dais, floor |
| [living-atmosphere-immersive.png](../../screenshots/living-atmosphere-immersive.png) | 1440×900 | the clean overview comparison (no page chrome) |
| [arena-theatre-clean-live.png](../../screenshots/arena-theatre-clean-live.png) | 1440×900 | six-card fighter rail comparison (all six names cut) |

**Measured** (Pillow, 360-px-wide downscale of the 1440 px PNG, Rec. 601 luma; sat = mean HSV S;
vivid = S > 0.65 and max > 90; numbers are % of pixels):

| Shot | mean luma | < 20 | > 200 | sat | vivid |
| --- | ---: | ---: | ---: | ---: | ---: |
| arena-humiliation-strike | 45.8 | 40.8 | 0.5 | 0.48 | 0.6 |
| arena-humiliation-windup | 46.4 | 42.2 | 0.2 | 0.51 | 0.6 |
| madchen first verdict | 59.7 | 28.0 | 0.1 | 0.55 | 0.3 |
| madchen first blood | 57.3 | 35.3 | 0.8 | 0.52 | 0.7 |
| world-war-footing | 32.0 | 35.2 | 0.0 | 0.37 | 1.2 |
| domus-office | 47.6 | 21.2 | 0.1 | 0.45 | 5.0 |
| chancery-veil | 29.5 | 33.0 | 0.1 | 0.31 | 0.2 |
| living-atmosphere-immersive | 41.5 | 23.5 | 0.0 | 0.47 | 4.1 |
| world canvas only (20,483)→(1420,1250) | 37.6 | 31.3 | 0.0 | — | — |

- Boundary: at x=720 in `world-war-footing-live.png` row 483 is (114,94,53), row 484 is the sky
  (11,18,32) → canvas top 483 = 38.3 % of 1260. At 900 px tall, 900 − 483 = 417 px remain (46.3 %);
  80 vh = 720 px. Canvas crop is 1400×767; luma thirds 32.4 / 43.5 / 37.0.
- 22 pre-canvas controls counted from source: 16 landmark buttons (`:8521-8535`, keys from
  `LANDMARK_CAMERAS :435-471`) + 5 office chips (`:8539-8573`) + 1 camera toggle (`:8507-8517`).
- In the verdict capture the left fighter's brightest robe blue samples (123,209,206), next to holo
  cyan `#3ee8d2` (62,232,210); the right robe is (17,31,81).
- Region means in the overview: sea-left 17.4, sea-right 41.7, city 49.1, sky 29.9 — the sea is not
  brighter than the city, so no value claim is made about it.

**Source and docs read.** `CLAUDE.md`; `docs/gamedev-team/README.md` (Wave 87 row); `LEARNINGS.md`
last ~80 lines; `docs/civic-art-direction.md` (palette and grammar :20-42; W14-21 :377-536);
`docs/living-atmosphere.md`; `docs/artwork-gallery.md`; `docs/blender-mcp.md`;
`docs/atlantis-aether-eclipse.md`; `docs/arena-humiliation-verdict.md`; the Wave 19 art report
(`../wave-19/06-art-director.md`, 158 lines); `src/components/world3d/index.ts`;
`ImperiumWorld3DView.tsx` (:435-524, :8488-8649); `CombatArena3D.tsx` (:350-410, :4851-5169,
:5931-6045); `DomusCeremony3D.tsx` (:266-288); `CouncilView.tsx` (:1015-1084, :1151-1179);
`officePractices.ts` (:32-38); tests `city-story-truth.mjs` (:150-155), `madchen-blood-rites.mjs`,
`chancery-veil.mjs`, `living-atmosphere.mjs`.

**Commands run** — read-only only: `git log --oneline -20` (HEAD `ba28d8e`), `ls`, `grep`, `sed`,
`wc`, and `python3` + Pillow for the numbers above. No `npm test`, no `npm run lint`, no build, no
E2E, no browser, no Blender. Inspection crops exist only at `/tmp/ad-crop-*.png`.

## Findings

Sev: **P1** = directly undercuts "graphically stunning" at a marquee moment; **P2** = clear loss of
polish. All recommendations are direction-level; exact geometry/material tuning is seat 07's.

| ID | Sev | Evidence (`file:line` or exact copy) | Impact / repro | Recommended fix |
| --- | --- | --- | --- | --- |
| AD-01 | P1 | `world-war-footing-live.png`: first sky pixel at x=720 is y=484 → canvas top 483 = 38.3 % of the 1440×1260 clip. `ImperiumWorld3DView.tsx:8488-8574` = h2 + 4-line p (:8496-8505) + 16 landmark buttons (:8521-8535) + 5 office chips (:8539-8573) + camera toggle (:8507-8517) = 22 controls before `world3d-stage` (:8580); canvas :8594-8600 `h-[80vh]` (:8599). | At 1440×900 the 720 px stage starts at 483 and leaves 417 px (46.3 %) of live 3D in the first viewport. The "primary play surface" opens as a 2D menu (`CLAUDE.md`: "The 3D viewport is the full-width hero"). Repro: load 3D Imperium at 1440×900; scroll 483. | Collapse the paragraph, landmarks and offices into one `Travel ▾` `<details>` (keep testids; E2E opens it), move the camera toggle to the in-canvas cluster (:8603-8641), instruction → `?` tooltip. Target canvas top ≤ 260 and ≤ 3 controls above. → W2-FIRST-FRAME-01. |
| AD-02 | P1 | `CombatArena3D.tsx:4968` `linear-gradient(180deg, #FFF6E6 0%, #FFE29A 30%, #FF9BD1 68%, #B44BD6 100%)` on `HUMILIATION` (:4976); glow `drop-shadow(0 0 32px rgba(255,130,210,0.8))` (:4973); full-screen `radial-gradient(... rgba(34,8,34,0.5) ...)` (:4946); blur(7px) slam (:4924-4932). Rule: `civic-art-direction.md:26` "no screen wash, vignette or crosshatch"; palette :34-42 has no pink; :29 cyan/violet are holo only. | The loudest new frame reads as a streaming thumbnail, not a Roman broadside, and the vignette breaks the one written rule that keeps the 3D "ink-woodcut". Repro: trigger humiliation in the arena; 4-stop gradient + magenta glow + vignette. | Keep the 156 px clamp and the slam. Flat cream-on-oxblood word with a hard ink shadow, hairline rule and crimson seal; drop the gradient, clip and glow; drop the vignette (the letterbox is enough). Unify `FATALITY` and the cream wind-up card into one "decree" language. → runner-up W2-VERDICT-INK-01. |
| AD-03 | P1 | `domus-office-live.png`: two gold rigs, pale blank heads, two cyan halo rings. `DomusCeremony3D.tsx:266-288` `buildArticulatedHumanoid` via `addRig`; `CAST_SCALE` 1.48 / 1.42 / 1.40 (:268); the same rigs stand in `madchen-rites-first-verdict-live.png`. W19 AD-06 still open (`../wave-19/06-art-director.md:92`). | Every close-up human moment (oath, duel, mercy) is carried by mannequins at 200–300 px — the place "graphically stunning" fails most. Repro: enter the Investiture; look at the two actors. | Direction: a silhouette gate (black-and-white thumbnail read: hood / laurel / crest) before any cast capture; interim, use the keepers' bespoke GLBs for sovereign and councillor; book Domus-cast GLBs in the asset forge. No geometry editing here. |
| AD-04 | P2 | `madchen-rites-first-blood-live.png` cards read `LYRA CORV…` and `CORRUPTE…`, both `Gladius & Sc…`; source `CombatArena3D.tsx:5974` `w-[170px]`, name `truncate` :5988, weapon `truncate` :6010; six-card `arena-theatre-clean-live.png` cuts all six names. | The show's only cast list cannot state who is fighting: the epithet is the identity in a 6-card bill ("LEAD" + HP + tiny type eat the row). Repro: open the arena rail at 1440×900 with a full card. | Let names wrap to two lines or widen cards to ~220 px; move HP to its own corner; move the weapon line to a `title`. Add a `scrollWidth ≤ clientWidth` check for names in the arena E2E. |
| AD-05 | P2 | In `madchen-rites-first-verdict-live.png` the left robe's lit blue samples (123,209,206), next to holo cyan `#3ee8d2` (62,232,210); the right robe (17,31,81) navy is outside the palette; `civic-art-direction.md:29` "Cyan is the ghost in the machine". | Cyan stops meaning "hologram" and the arena's warm/cold hierarchy flattens: sand + blue robes + red blood + gold reads as four equal voices. | Cloth from the non-emissive palette only (ink / umber, bone, oxblood, ochre); cyan only for holo, glass, effects. Use sash / cloak trim for faction colour. |
| AD-06 | P2 | `chancery-veil-live.png` is the Council "Shadow Politics & Scandals" page: `CouncilView.tsx:1059-1069` an `h-44` `rivalLeaders` plate "Conclave of Foreign Rival Leaders & Regulatory Tribunals" above "The Unwritten Name — Nomen Indictum" (:1151); a walkable chancery exists (`ImperiumWorld3DView.tsx:455-459`). | The newest marquee feature's whole visual is a 2D boardroom plate — the "new 2D dashboard when a 3D cue can carry it" failure. Repro: Council → Shadow Politics & Scandals. | Anchor the offer at the Chancery 3D dossier / camera shot (`LANDMARK_CAMERAS.chancery`); if the Council card must keep it, shrink the plate to a 64 px seal and reuse the in-world look. |

### What is already strong — keep (no change requested)

- **STR-01 Skyline.** Eclipse disc, black towers, red cones, cyan sea read instantly: `world-war-footing`
  measures 32.0 mean luma, 0.0 % > 200 and 1.2 % vivid — a disciplined, never-blown establishing frame
  (palette `civic-art-direction.md:34-42`).
- **STR-02 Arena architecture.** Six-tier cavea, iron gate, braziers and the crew of guards give the
  arena the strongest light sources and the best long shadows in the set
  (`arena-humiliation-windup-live.png`). This is the build's high-water staging.
- **STR-03 Wind-up decree type.** `CombatArena3D.tsx:4953` `clamp(20px,3vw,42px)` / tracking `.18em`
  / `#F5DBA0` — "THE THUMBS TURN TO MOCKERY" and "THE HALO ANSWERS" are the best typography in the
  build and pair with the W19 cream serif.
- **STR-04 Humiliation is staged, not a toast.** The 5-prop deck (`docs/arena-humiliation-verdict.md`),
  staged in 3D, plus the crowd line "The crowd roars with laughter — 'Suck on that, champion!'".
- **STR-05 Immersive mode.** `living-atmosphere-immersive.png` (1440×900) is almost pure world:
  44 pickables, legible plate labels, no chrome — proof the scene can stand alone, and the acceptance
  look for W2-FIRST-FRAME-01.
- **STR-06 Plate grammar.** Name + motto at 1440 in the immersive shot is readable and hierarchical;
  the label system does not need a redesign, only room.

## Wave-2 task

### W2-FIRST-FRAME-01 — Let the 3D city own the first frame

**Goal.** At 1440×900 the first screen of 3D Imperium is the city, not a menu. The canvas starts
≤ 260 px from the page top (measured 483 in the 1440×1260 top-page clip), ≥ 540 px of the 80 vh
stage is in the first viewport (measured 417), and ≤ 3 controls render above the stage (measured
22). All 16 landmarks, 5 office chips, the camera toggle and every `data-testid` survive behind one
`Travel ▾` disclosure.

**Files.**
- `src/components/ImperiumWorld3DView.tsx:8488-8574` — replace the helper paragraph (:8496-8505),
  the 16 landmark buttons (:8521-8535), the offices strip (:8539-8573) and the camera toggle
  (:8507-8517) with a one-line title + `Travel ▾` toggle (`data-testid="world3d-travel-toggle"`).
  Move the camera toggle into the in-canvas cluster (:8603-8641). Keep every `data-testid`; close
  the disclosure after a landmark click. Do not touch `LANDMARK_CAMERAS` (:435-471).
- `tests/e2e/city-story-truth.mjs:150-155` — keep the 1440×1260 `world-war-footing-live.png`
  capture, add the first-frame assertions below, and add an `openTravel()` helper (click the
  toggle when closed) used before landmark clicks.
- `tests/e2e/living-atmosphere.mjs`, `tests/e2e/civic-role-open-world.mjs`, and any test that calls
  `world3d-landmark-*` — call the helper first (`grep -rn "world3d-landmark-" tests/e2e`).
- `docs/civic-art-direction.md` — one line: "First frame: canvas starts ≤ 260 px at 1440×900 and
  ≤ 3 controls sit above the stage."

**Acceptance (testable).**
1. At the 1440×900 E2E viewport, evaluate in-page: canvas `getBoundingClientRect().top ≤ 260`;
   `Math.min(innerHeight, rect.bottom) - rect.top ≥ 540`; count of visible
   `button, summary, a, [role="button"]` before the canvas ≤ 3. Current: top 483, 417 visible,
   22 controls.
2. `world3d-travel-toggle` exists and is closed by default; after click, all 16
   `[data-testid^="world3d-landmark-"]` and 5 `[data-testid^="world3d-office-chip-"]` exist;
   `world3d-landmark-domus` sets `data-world-active-landmark="domus"` and closes the disclosure.
   The camera toggle lives inside `world3d-immersive-controls` in the canvas overlay.
3. `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/city-story-truth.mjs` passes and rewrites
   `docs/screenshots/world-war-footing-live.png`; the new assertions hold in that 1440×1260 clip.
4. `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/living-atmosphere.mjs` and
   `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/civic-role-open-world.mjs` pass (immersive enter/exit,
   44 pickables, labels toggle).
5. `npm run lint` passes; `git diff --stat` touches only the listed files. No shader, material,
   camera, pickable, save or binary changes.

**Out of scope.** `LANDMARK_CAMERAS` and the overview pose (:435-471) — a separate framing task; any
new 3D asset / texture / GLB; the 80 vh height rule; the arena HUD (AD-02, AD-04); the cast
(AD-03); the cyan robe palette (AD-05); the Chancery Council page (AD-06).

**Runner-up.** W2-VERDICT-INK-01 — "the decree, not the gradient": `CombatArena3D.tsx:4946-4977`
— remove the 4-stop pink→violet gradient, the 32 px magenta glow and the full-screen vignette;
flat cream/oxblood `HUMILIATION` at the same 156 px clamp and slam, same grammar as the cream
wind-up; assert no saturated magenta in the title band. Fastest restyle of the loudest frame if
W2-FIRST-FRAME-01 stalls.

## Confidence

**High** — on the 22 pre-canvas controls, the 483 px canvas top, the gradient strings and the
vignette: source greps and a direct pixel row scan agree. **High** — on the fighter-card truncation
and the "Conclave of Foreign Rival Leaders & Regulatory Tribunals" caption: the text is literal in
both the PNG and the source. **Medium** — on the taste calls (which frame is "stunning", the
cyan-robe judgement, the priority of the stock cast); these are one reviewer's read, with a
measured colour sample only for the robe. **Low** — on whether these defects appear in a fresh
default save state: the 3D capture is a seeded Magistrate+ save (`city-story-truth.mjs`).

**Unverified:**
- No app launch, no E2E, no `npm test`, no `npm run lint`, no build, no browser, no Blender — every
  claim is source at rest plus committed PNGs.
- 483 px top and 417 px visible come from a pixel scan of a 1440×1260 top-page clip, not a
  1440×900 capture; 417 is arithmetic from 900 − 483 and 80 vh = 720.
- Pixel statistics are computed on 360-px-wide downscales; colours are approximate, not calibrated
  luminance, and no numeric contrast-ratio accessibility check was done.
- The screenshot may reflect a fixed seeded state (Magistrate+, 44 pickables); another save may
  show a different label set.
- I did not re-measure the doc claim "9/9 hi-res actors, 151 skinned meshes, 20 bones"
  (`docs/arena-humiliation-verdict.md`) — quoted as doc, not verified.
- The screenshot timestamps are file mtimes only; I did not verify them against a live session.
- The E2E helper names and assertions in Acceptance are a proposal, not run.
- AD-03's "still stock" claim relies on `DomusCeremony3D.tsx:266-288` at HEAD, not on a newest
  cast commit; I did not inspect the rig internals.
- I did not read every `docs/screenshots/*.png` (nine opened).

Only file written is this report. No app/tests/git changes.
