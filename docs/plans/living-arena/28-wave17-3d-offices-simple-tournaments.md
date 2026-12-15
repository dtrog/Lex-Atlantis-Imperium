# 28 · Wave 17 — 3D World Offices & Simpler Tournaments

## A. The five Doctrinal Offices visible in the 3D world

- `ImperiumWorld3DView.tsx`:
  - Add five office **pavilion landmarks** in the open plaza south of the palace
    (around z 2.7–4.4), one per `OFFICE_PRACTICE_IDS`:
    eugenicist `(-5.4, 0, 2.7)` teal, chemist `(-2.8, 0, 4.0)` violet,
    psychiatrist `(0, 0, 4.4)` blue, executioner `(2.8, 0, 4.0)` red,
    libitinarius `(5.4, 0, 2.7)` gold.
  - Each pavilion: a marble dais, a basalt pedestal, a unique glowing geometric
    glyph (octahedron/icosahedron/sphere/cone/cube) and a static label with the
    office name and latin title. All meshes carry entity id `entity_office_<id>`
    so clicking any part selects the office.
  - Add `WorldLandmarkId` `'offices'`, camera preset label **Doctrinal Offices**
    (pos around `[0, 7.2, 13.5]`, target `[0, 0.4, 2.6]`). Add it to
    `landmarkEntityMap` (prefer the held office when it is one of the five,
    otherwise eugenicist).
  - Add `WorldEntityMetadata.category` `'Doctrinal Office'` and action target
    `{ kind: 'office_practice' }`; add a `onOpenOfficePractica?: () => void` prop.
    Each office metadata entry built from `officePracticeView(campaign,id)`:
    - id `entity_office_<id>`, name `Office of the <Name>`, subtitle
      `<latin> · Your Office` when held (currentOfficeId === id; Imperator sees
      all as held), otherwise `<latin> · Not currently held`.
    - description: view.blurb + current access line (held/requires office) +
      subject count / cycle state.
    - image paths: eugenicist `ASSET_PATHS.loreEugenicist`, chemist
      `loreChemistViceVaults`, psychiatrist `loreMedicusAnimiAsylum`,
      executioner `loreDamnatioAdBestias`, libitinarius `loreLibitinariusMortuary`.
    - statsLine: held state, eligible subject count, practice state
      (`Practised this cycle` / `Office required` / `Not ready` / `Practice ready`).
    - actionLabel `Open Office Practica`; actionTarget `{kind:'office_practice'}`.
  - Dossier action handler: `office_practice` calls `onOpenOfficePractica` (fallback
    `onNavigateTheater('polity')` if prop missing). Add a **Doctrinal Offices**
    strip in the top 3D panel with five chips (`data-testid="world3d-office-chip-<id>"`),
    showing names and a `Your office` marker for the held one; clicking a chip
    jumps to the offices landmark and selects that office dossier. Intro copy
    mentions Doctrinal Offices.
  - Update the world entity count naturally (five more).
- `App.tsx`: pass `onOpenOfficePractica`:
  clear then next-tick `setGuidePolityTab('arena')` and `setTheater('polity')`
  (same one-shot pattern as other guide navigation) so the dossier action lands
  on the Arena tab where OfficePracticesPanel lives.
- Tests: source-level checks for all five landmark ids/metadata/geometry/chips,
  landmark camera, action target + App callback wiring, and
  `computeStructuralSceneKey` does not need extra office fields (existing
  behavior). Browser proof: navigate to 3D world, see five chips, click an office
  chip/dossier action, verify selected office dossier + Arena tab/Practica panel.

## B. Simpler tournaments (`ArenaSeasonBoard.tsx`)

- The active Ludus Magni board defaults to a **compact view**:
  - only header (`arena-season-header`, phase/round/laurels/rank/next line) and a
    compact **next-action strip** are visible initially;
  - the long rival list, full patron cards, detailed Grand Munus card, recap,
    honours, and footer details live in a collapsible
    `data-testid="arena-season-details"` wrapper with `hidden={!detailsOpen}`;
  - a toggle button `data-testid="arena-season-details-toggle"` with
    `aria-expanded={detailsOpen}` and text `Show tournament details` /
    `Hide tournament details`;
  - visible quick actions (only when an action is actually possible):
    - programme with a stageable open patron request → `data-testid="arena-quick-stage"`
      button `Stage {patronName}'s card` → `onStagePatron(request.id)`;
    - finale offered → `data-testid="arena-quick-finale"` button
      `Enter the Grand Munus` → `onEnterFinale()`;
    - otherwise a concise hint (no action button).
  - when phase is `programme` and no card is stageable, the hint directs the
    player to advance the cycle; do not invent an action.
- All existing test ids and DOM nodes remain present inside the details wrapper
  (existing E2E `querySelector`/DOM `.click()` flows keep working); the default
  view is genuinely compact and the toggle reveals the detail.
- Also tuck the **Arena Circuit & Imperator's Demand** block in Polity Arena into
  a collapsed `<details data-testid="arena-circuit-details">` with a summary
  `Arena Circuit & Imperator's Demand`; all its text remains in the DOM.
- Tests/source: default `detailsOpen === false`, hidden wrapper, toggle
  aria-expanded, quick stage/finale presence and callback wiring; no engine
  changes to season rules. Existing engine tests unchanged.
- Docs/parity: update arena guide/gameplay/DOCUMENTATION with the simplified
  default + toggle + quick actions, and update any pinned old board-layout
  prose; new parity row(s)/checks. Browser proof: default compact board (hidden
  details), quick stage works, toggle reveals details; existing LA-04/05/06
  still pass. Screenshot refresh if useful.
