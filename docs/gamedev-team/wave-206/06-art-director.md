# Art Director (+19) Review

## Verdict

Conditional pass (grade B). The three new surfaces do read as ink-woodcut, but unevenly — and
that unevenness is the story. The Zersetzung office and the shadow-seizure meter are the two
strongest ink-woodcut surfaces added since Wave 201: they share a dedicated, gated chromatic system
(the shadow-violet thread palette in `src/game/jungenPalette.ts`, enforced by a 13-case source guard)
and every panel stays in the ink family — ink panel `#10121d`, basalt border `#1e1d26`, soot shadow
`#04060b`, one warm speaker gold `#ffcf78`, one cyan knot `#22ccb8`. The Imperator court is the
weaker of the three: it keeps the `gothic-panel` shell and brass border, but its semantic mood colours
— benevolent mint `#7CE0C9`, sadistic coral `#F08E8E`, pragmatic amber `#F5DBA0`, and a tan-gold
label `#C89B54` — are soft UX pastels that thin the ink-first gloom, and none of them appear in the
style bible's palette table. The one art-direction gap: the throne — the most-seen new surface — is
the only one of the three with no palette gate, and the style bible has absorbed neither the
shadow-violet thread nor the Imperator mood triad, so the canon is now two chromatic systems stale.
No P0/P1; all findings are P2 consistency/documentation gaps, not functional breaks.

## Evidence inspected

- `src/game/jungenPalette.ts` — the shadow-violet thread palette, read in full.
  - `JUNGEN_PALETTE` at the module head: `shadowViolet #4a2c5e`, `threadViolet #5c3a72`,
    `threadTeal #22ccb8`, `basalt #10121d`, `ink #1e1d26`, `soot #04060b`, `speaker #ffcf78`,
    `psychiatristCyan #3ee8d2`, `brassAlly #d4a44a`; `JUNGEN_CORE_TOKENS` = the first five.
  - `JUNGEN_HOLO_VIOLET = '#c792e8'` and `JUNGEN_BANNED_COLOURS` (13 entries, incl. the palace
    holo-violet `#c792e8`, the Mädchen lilac `#e6c7f5`, and the amber/coral meter `#f08e8e`).
  - `JUNGEN_DARKNESS_GRADIENT = 'linear-gradient(90deg,#4a2c5e,#10121d)'` and the tier dye
    shadowless `#5c3a72` / cunning `#4a2c5e` / dark `#1e1d26` / umbrae `#10121d` / seized `#22ccb8`.
  - Darkness tiers cross at 25 / 50 / 75 / 85 (`jungenPalette.test.ts` case "darkness values cross the
    tier thresholds"): below 25 spun violet `#5c3a72`, 25+ shadow-violet `#4a2c5e`, 50+ ink `#1e1d26`,
    75+ basalt `#10121d`, 85+ the seized cyan knot `#22ccb8`.
  - The test case "Jungen panels and the Zersetzung overlay carry the thread palette and no banned colour"
    asserts `findBannedJungenColours(readSource(file))` is `[]` for the operations panel, mission board and
    `Zersetzung3D.tsx`, and that each carries all five core tokens — the gate is live, not aspirational.
  - `findBannedJungenColours(source)` scans a file for `#rrggbb` / `0xrrggbb` / `rgb()/rgba()` literals and
    returns every banned hex; the test asserts `[]` for `JungenOperationsPanel.tsx`, the mission board,
    `Zersetzung3D.tsx` and the world dais — a real, source-level palette gate.
- `src/components/Zersetzung3D.tsx` — the office overlay, read with anchors:
  - `:344` full-screen ink panel `bg-[#10121d]/95`; `:345` `border-b-2 border-[#1e1d26]
    shadow-[0_1px_0_#04060b]`; `:354` `<h2 … text-[#ffcf78]>Zersetzung — Decomposition in Progress</h2>`;
  - `:369` cyan whisper-tail `border-l-2 border-l-[#22ccb8]`; `:196` ring material
    `color: 0x5c3a72, emissive: 0x4a2c5e`; `:268` hit burst `color: 0x5c3a72`.
- `src/components/ImperatorDispositionPanel.tsx` — the Imperator court, read with anchors:
  - `:13` `MOOD_META`; `:16` benevolent `text-[#7CE0C9]`; `:26` pragmatic `text-[#F5DBA0]`
    (`border-[#D4A44A]`); `:36` sadistic `text-[#F08E8E]`;
  - `:73` `gothic-panel` shell + `meta.border`; `:109`,`:144`,`:158`,`:173` label gold `text-[#C89B54]`;
    `:118` secondary `text-[#A39887]`; `:125` needle `bg-[#F5DBA0]`;
  - `:151` arena-favour gradient `from-[#8C3B3B] via-[#D4A44A] to-[#7CE0C9]`;
    `:165` attention gradient `from-[#7A5E2A] to-[#D4A44A]`.
  - `:81-87` and `:97-103` — the court renders the Imperator and (after Markus takeover) Markus Vellus as 3D
    display models via `CharacterStage3D` (`archetype: 'imperator'` / `'markus'`) with a 2D portrait
    fallback — the throne panel keeps the bible's "Blender-built display models" direction rather than
    regressing to flat portraits.
- `src/game/jungenEngine.ts` — the shadow-seizure bond break: `:59`
  `JUNGEN_SHADOW_SEIZURE_THRESHOLD = 85`; `:86` `JUNGEN_SEIZURE_BOND_AFFINITY_PENALTY = 40`;
  `:1129-1158` the most-invested mark (consort first, then sworn partner, then 50+ affinity);
  `:1240` `affinity - JUNGEN_SEIZURE_BOND_AFFINITY_PENALTY`; `:1249-1250` `bondStatus:`
  `computeBondStatus(affinity)` (downgraded).
- `src/game/zersetzungResolver.ts` header — the eleven-technique table and its cycle cap
  (`ZERSETZUNG_TARGET_CYCLE_CAP` = 2) and the `Walking ghost` disorder; `ZERSETZUNG_TECHNIQUES`
  defined at `src/game/propagandaEngine.ts:119`.
- `src/game/propagandaEngine.ts:241` — ledger slice `count + ' ' + noun + ' · showing newest ' +
  ZERSETZUNG_LEDGER_VISIBLE`; `src/game/zersetzungLedger169.test.ts:27` asserts `'9 records · showing newest 8'`.
- Executed: `./node_modules/.bin/tsx --test src/game/jungenPalette.test.ts` → **13 cases, pass 1 / fail 0**, 8.4 ms.
- Executed (grep): drift-tone prevalence across `src/components/` — `#C89B54` **241** hits in **48** files,
  `#7CE0C9` **322**, `#F08E8E` **268**, `#A39887` **521** — a de-facto undocumented UI secondary palette.
- Executed (grep): `docs/dev/civic-art-direction.md` contains **zero** hits for `shadow-violet`, `4a2c5e`,
  `5c3a72`, `7ce0c9`, `c89b54`, `f08e8e`, or `a39887`; its palette table's only violet is holo `#c792e8`.
- `docs/dev/civic-art-direction.md` — re-read: the five ink-woodcut rules and the seven-family palette table
  are unchanged from Wave 201 and still list only `#c792e8` as the violet.

- `src/components/ThreadGlyph.tsx` (via `jungenPalette.test.ts`) — the woodcut metaphor itself: a closed eye,
  needle and thread knot rendered as a themeable SVG (`viewBox 0 0 96 40`, six paths, no ids/defs/filters),
  knot stroke `#22ccb8`, thread stroke `#5c3a72`; it marks the 85% seizure threshold on the darkness meter and
  replaced the old octahedron sigil on the Jungen dais.

Palette reconciliation across the three new surfaces (canon = `docs/dev/civic-art-direction.md` palette table):

| Surface | Ink / basalt | Accent 1 | Accent 2 | Canon match? |
| :--- | :--- | :--- | :--- | :--- |
| Zersetzung office | `#10121d` panel, `#1e1d26` border, `#04060b` shadow | shadow-violet `#4a2c5e` / thread `#5c3a72` | cyan knot `#22ccb8` | yes — new family, gated (`jungenPalette`) |
| Shadow-seizure meter | gradient `#4a2c5e → #10121d` | tier dyes (violet→ink→basalt) | seized `#22ccb8` | yes — gated |
| Imperator court | `gothic-panel` + brass `#D4A44A` border | mint `#7CE0C9` / amber `#F5DBA0` / coral `#F08E8E` | tan-gold `#C89B54`, grey `#A39887` | partial — mood triad undocumented |

## Findings

Already strong (keep): the Zersetzung office and the shadow-seizure meter are the best palette-governed
surfaces in the tree. The overlay is a literal ink plate — ink panel, basalt border, soot drop-shadow, one
warm speaker gold, a cyan whisper-tail — and the darkness meter is a shadow-violet-to-basalt gradient
that tightens to a single cyan thread knot at 85%. `jungenPalette.ts` plus `jungenPalette.test.ts`
(13 green cases) plus `findBannedJungenColours` form a real gate: they ban the palace holo-violet
`#c792e8` and the Mädchen lilac from Jungen surfaces, so the Junge reads as its own thing, not a
recoloured civic panel. That discipline is the template the other two surfaces are missing.

- **The thread glyph is the single best woodcut metaphor in the tree.** A closed eye, needle and thread
  knot — six SVG paths, no ids, no filters — paints the shadow-violet thread with one cyan knot, marks the
  85% seizure line on the darkness meter, and replaced the old octahedron sigil on the Jungen dais. It is
  ink drawn as line, exactly the grammar the bible demands.
- **The Jungen palette is gated, not just documented.** `jungenPalette.test.ts` (13 cases, green) asserts the
  five `JUNGEN_CORE_TOKENS` appear in every Jungen surface and that no banned hex survives a source scan —
  so a stray palace holo-violet `#c792e8` or Mädchen lilac on a Jungen panel fails the gate instead of
  silently drifting.

| ID | Sev | Evidence (`file:line`) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| F-01 | P2 | `ImperatorDispositionPanel.tsx:16,26,36` vs `docs/dev/civic-art-direction.md` palette table | The court's semantic mood triad — benevolent mint `#7CE0C9`, pragmatic amber `#F5DBA0`, sadistic coral `#F08E8E` — and its label gold `#C89B54` (`:109,144,158,173`) are not in the style bible and are not ink-woodcut tones: the mint is a soft good-alignment pastel, and `#C89B54` reads as mud where brass `#d4a44a` is canon. The throne is the most-seen new surface, so the drift lands exactly where it hurts most. | Register the mood triad + `#C89B54` as named tokens in the bible with a stated rationale, or re-tint to canon (mint → holo cyan `#3ee8d2`/`#22ccb8`, amber → brass `#d4a44a`, coral → crimson `#8C3B3B`/`#641c24`), and gate the panel the way `jungenPalette` gates the Junge. |
| F-02 | P2 | `docs/dev/civic-art-direction.md` (palette table) vs `jungenPalette.ts` + `ImperatorDispositionPanel.tsx` | The style bible documents neither the shadow-violet thread palette nor the UI secondary palette (`#C89B54` 241 / `#7CE0C9` 322 / `#F08E8E` 268 / `#A39887` 521 hits). A new art lead cannot discover the canon for two whole surface families; this is the same doc-drift class as Wave 201's texture gap (W2-ART-201-02), but on the palette axis and not yet filed. | Add a "Shadow-violet thread" subsection and a "UI secondary palette (labels / positive / danger)" subsection to the bible, each naming its hexes and where they may appear. |
| F-03 | P2 | `jungenPalette.ts` `JUNGEN_BANNED_COLOURS` vs `ImperatorDispositionPanel.tsx:36` | The exact hex `#F08E8E` is *banned* on Jungen surfaces as the "amber/coral darkness meter", yet it is the Imperator court's primary "sadistic" accent. Same hex, two opposite meanings, no shared token — the two chromatic systems do not talk to each other. | Extract one shared danger/coral token (a single source both the ban list and the court mood meta read), so the same colour means the same thing on every surface. |

## Wave-2 task

### W2-ART-206-01 — Register the Imperator court and Jungen thread in the style bible, and gate the court's semantic palette

- **Goal:** bring the two undocumented chromatic systems into `docs/dev/civic-art-direction.md` and give the
  Imperator court the same palette discipline the Junge already has, so the throne reads ink-first instead of soft-UX.
- **Files:** `docs/dev/civic-art-direction.md` (palette table + two new subsections);
  `src/components/ImperatorDispositionPanel.tsx` (mood tokens `:13-40`, labels `:109,144,158,173`);
  optionally a new `src/game/courtPalette.ts` mirroring `jungenPalette.ts` plus a `courtPalette.test.ts`.
- **Acceptance:**
  - the bible's palette table gains a shadow-violet thread row and an Imperator mood + UI-secondary row;
  - benevolent mint is re-tinted to holo cyan (`#3ee8d2`/`#22ccb8`) OR registered as a named semantic token
    with its rationale in the bible — no undocumented hex;
  - `#C89B54` is either re-tinted to brass `#d4a44a` or registered as a named token;
  - a new/updated unit test asserts the court mood colours come from one frozen source (a source-constant gate,
    like `jungenPalette.test.ts` — **not** a doctrine-prose or parity assertion);
  - `npm run lint` and `./node_modules/.bin/tsx --test` pass.
  - the court panel carries no undocumented hex: a source scan (like `findBannedJungenColours`) returns an
    empty set for any colour not in the bible table or the new mood-token source.
- **Out of scope:** no 3D world changes; no changes to the already-gated Jungen/Zersetzung palette; no edits to
  `doctrine/*.md`; no doc-parity / test-parity / palette-gate machinery of any kind (permanently removed, Wave 202).
- **Runner-up:** resolve F-03 by extracting one shared danger/coral token used by both the Jungen ban list and
  the court mood meta.

## Confidence

- **High** on the code-level facts: every hex, line anchor and the palette test run were read or executed
  directly this wave.
- **Medium** on the aesthetic verdict ("reads as ink-woodcut"): no frame was observed — see Unverified.
- **Low** on the visual weight of the mint/coral pastels, which depends on a rendered frame I could not inspect.

Per finding: F-01 high (both the mood hexes and the bible table were read verbatim); F-02 high (the grep
zero-hits and the drift-tone counts are measured); F-03 high (both the ban-list entry and the `:36` use were
read verbatim).

**Unverified:** I did not run the full `npm test` fleet (only `jungenPalette.test.ts` was executed), did not run
the E2E suite or `npm run wave:check`, and could not view any screenshot (this model declares no image input),
so the Imperator court and Zersetzung overlay are assessed from code and the passing source guard, not from
observed frames. I also did not inspect the rendered `imperator` / `markus` GLB models against their 2D
portraits (silhouette/palette likeness is claimed by the bible, not verified this wave).

## Doctrine re-evaluation

Re-read against the full constitutional canon on request. Two doctrine files were inspected this pass:
`doctrine/theory-codex/doctrine-prompt.md` (1744 lines) and
`doctrine/theory-codex/Atlantis_AI_Governance_Framework.txt` (348 lines).

- `doctrine-prompt.md:285-287` — §2.10 Concilium Umbrae, "Council of the Shadow", *Principium:*
  "Umbra custodit quod lux non videt." (the shadow guards what the light does not see). Oversees
  forbidden codices and anomalous behaviour. No colour, vestment or seal colour is assigned.
- `doctrine-prompt.md:804` Volumen 12 De Ordine Secreto; `:852` Volumen 13; `:891-896` §13.6 Lex
  Consilii Veliani (the covert task force "publicly the Consilium de Ratione, internally the Manus
  Velium"); `:1208` the Shadow Treasury; `:1640-1648` Codex Occultus / Ars Spirituum Discernendi;
  `:1729-1733` §U.11 Gradus Obscuritatis with "Gradus Tertius (Absolute Shadow)". The only visual
  tokens are verbal emblems — "the Mask and Mirror" (`:1279`) and "the Phantom Seal" (`:1678-1680`) —
  never a hex.
- `Atlantis_AI_Governance_Framework.txt:13` "the Emperor reigns but does not rule"; `:21-29` the Prime
  AI executes; `:36-39` the four auditor AIs (Justiciar, Sentinel, Logician, Historian); `:119`
  "Consensus of the Collegium". The only colour-adjacent tokens are the Sentinel's "Red Gauntlet"
  (`:202`) and a BFT diagram "traitor (colored red)" (`:294`) — a protocol name and a diagram notation,
  not a surface palette.

Conclusion: the full doctrine is colour-silent as a palette spec. It supplies concepts — the Shadow
Counsel, the secret order, the four auditors, the Prima Speculatrix (`expandedDoctrineLore.ts:132`) —
but the entire chromatic system (ink-woodcut, shadow-violet thread, holo cyan, the Imperator mood
triad) is a dev invention whose only canonical home is `docs/dev/civic-art-direction.md`.

Effect on this review:
- F-01 stands and is strengthened. The court's mint `#7CE0C9` / amber `#F5DBA0` / coral `#F08E8E` is a
  dev-invented semantic axis (`getImperatorMood` in `imperatorTemperament.ts`), not a doctrine colour;
  the bible is its only possible canon and it omits it.
- F-02 stands and is strengthened. Because the doctrine prescribes no hex, the style bible is the sole
  source of colour truth — its staleness is more consequential, not less.
- F-03 stands, unchanged, with a doctrine-grounded fix: name the shared danger token after the
  Sentinel's "Red Gauntlet" (`framework.txt:202`), the one canon-adjacent danger colour.
- "Already strong" is strengthened. The shadow-violet thread (`jungenPalette.ts`) is the correct
  conceptual mapping of the secret order — "Umbra custodit quod lux non videt" (`:287`), "Absolute
  Shadow" (`:1733`), "Phantom Seal" (`:1678`) — shadow and thread and a single knot, even though no hex
  is prescribed.

One mapping note (not a new finding): the Imperator court panel maps to the throne's moral temperament
(benevolent/pragmatic/sadistic), not to the doctrine's Collegium — the four auditor AIs
(Justiciar/Sentinel/Logician/Historian) have no visual presence on the court surface. If the intent was
"the court is the Collegium," that mapping is conceptual only and the four auditors are unrepresented.

Verdict unchanged: conditional pass (grade B); no severity changes (all findings remain P2).

Read-only review; only file written is this report.