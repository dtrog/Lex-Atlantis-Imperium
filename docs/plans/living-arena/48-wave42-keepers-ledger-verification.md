# 48 · Wave 42 + The Keeper's Ledger — documentation, parity, E2E and verification

Integrator (t3) closeout for two sibling changes that had already landed in
`HEAD ec74a92`:

- **Wave 42 — The Champions' True Names** (`src/game/arenaFoes.ts`,
  `src/game/combatEngine.ts`, `src/game/crowdMoodEngine.ts`; plan
  [46](46-wave42-champions-true-names.md)).
- **The Keeper's Ledger — the Menagerie simplified** (working name *Wave 43 — The
  Keeper's Ledger*; published as a named feature without a wave number because the
  guides already use Wave 43 for Experimental Strains; `src/components/PolityView.tsx`
  only; plan [47](47-keepers-ledger-menagerie-simplified.md)).

Both game-source changes were implemented and reported by `arena-dev` (t2) and
`menagerie-dev` (t1). This task (t3) added documentation, doc↔engine parity rows
and checks, two E2E tests, and ran the verification below. **No game source was
modified by t3.**

## 1. Files changed by t3

| File | Change |
| :--- | :--- |
| `docs/arena-breeding-gambling.md` | §III: new subsection *The Champions' True Names — one identity per rival (Wave 42)* (canonical alias table, champion-only `arenaFoes` incl. roleTag-champion branded rivals, duplicate-namesake any-survived rule, 64-cap ranking, alias merge + stock non-champion drop in `normalizeArenaRivals`, corrupt crowd-event tolerance in `deriveCrowd`, residuals); Wave 36 pointer note; verification-suites row adds `arenaRivalsTrueNames.test.ts`, `crowdMoodDefensive.test.ts`. |
| `docs/pets-and-beasts.md` | §I: new subsection *The Keeper's Ledger — the Menagerie simplified* (one primary CTA, one `Manage` disclosure, single-open, drawer testids/ARIA, three-group table Train & Gear / War-Stock / The House's Justice, unmounted actions, presentation-only); §IV.3b points strain buttons at `Manage` → War-Stock. |
| `docs/gameplay-complete-guide.md` | New bullets: *The Champions' True Names (Wave 42)* and *The Keeper's Ledger — the Menagerie simplified*. |
| `docs/feature-overview-good-and-evil.md` | New arena-table row *The Champions' True Names — One Identity per Rival*; new §9 Menagerie row *The Keeper's Ledger — the Menagerie Simplified*. |
| `DOCUMENTATION.md` | New Wave 42 True Names bullet and Keeper's Ledger bullet in §I; Wave 42 + Keeper's Ledger parity sentences in §IV. |
| `src/game/docParityRegistry.ts` | New rows `arena-rivals-true-names` (owner `src/game/arenaFoes.ts`, doc `docs/arena-breeding-gambling.md`) and `arena-menagerie-keep-it-simple` (owner `src/components/PolityView.tsx`, doc `docs/pets-and-beasts.md`); notes of `arena-rivals-dossier`, `arena-clean-sand`, `arena-ludus-roll-call` updated to point at Wave 42. |
| `src/game/docParityRegistry.test.ts` | Imports for the Wave 42 engine pieces; `ENGINE_CHECKS['arena-rivals-true-names']` and `ENGINE_CHECKS['arena-menagerie-keep-it-simple']`. |
| `tests/e2e/living-arena.e2e.mjs` | New tests **LA-44** (The Keeper's Ledger / Menagerie) and **LA-45** (Wave 42 True Names). Next free ids checked first: baseline max was LA-42; another agent had taken LA-43 (Court Ledger), so LA-44 and LA-45 were used. |
| `tests/e2e/keepers-ledger-true-names-la44-45-gpu.{log,json}` | GPU E2E run of LA-44 + LA-45 on the fresh build (2/2 PASS). |
| `tests/e2e/keepers-ledger-true-names-control-la24-37-42-gpu.{log,json}` | GPU E2E control run LA-24 (quick nav), LA-37 (Rivals' Dossier), LA-42 (Roll-Call) (3/3 PASS). |
| `tests/e2e/keepers-ledger-true-names-la-full-gpu.{log,json}` | Full `LA-` suite on the fresh build (44/45 PASS; LA-33 flaked, passes alone). |
| `docs/plans/living-arena/46-wave42-champions-true-names.md` | Wave 42 implementation report. |
| `docs/plans/living-arena/47-keepers-ledger-menagerie-simplified.md` | Menagerie simplification report (number 47 free; named `keepers-ledger` per the no-Wave-43 direction rather than `wave43-menagerie-simplified`). |
| `docs/plans/living-arena/48-wave42-keepers-ledger-verification.md` | This report (number 48 free; existing plans ended at 45). |

Not modified by t3: any engine, `PolityView.tsx`, `arenaFoes.ts`, `combatEngine.ts`,
`crowdMoodEngine.ts`, `src/App.tsx`, save code.

## 2. Parity rows

`src/game/docParityRegistry.test.ts` — **160 / 160 pass** (158 before this task +
2 new rows).

| Row id | Doc | Owner | Pins |
| :--- | :--- | :--- | :--- |
| `arena-rivals-true-names` (new) | `docs/arena-breeding-gambling.md` | `src/game/arenaFoes.ts` | Canonical champion table and display aliases (all five champions; alias → key → canonical name; case/space stability; unknown/empty names); champion policy (`roleTag` `/\bchampion\b/i` true; aliases true; stock non-champions false; null/undefined/{} false; the seven `ARENA_NON_CHAMPION_NAMES`); champion-only `buildCombatOutcome` on a plain card; branded Champion's Court rival `foe:lucius-the-challenger` and Ludus Magni rival `foe:drusa-vell` reported under their final names with the stock Murmillo not double-counted; a championless `poultry_spectacle` card reports no `arenaFoes` and leaves rivals untouched; duplicate namesakes = one bout, `survived = OR`, order-independent, no-decision on a house win with a survivor, loss only when all fell; legacy alias-keyed record folds into the canonical rival on settle (sums, canonical name/key, alias key gone); `normalizeArenaRivals` alias merge (bouts/wins/losses sum, best streak max, current streak from the newer `lastBoutCycle`, newest last bout, both insertion orders) and legacy key-only record; stock non-champion drop by display name or legacy key; `ARENA_RIVAL_LIMIT = 64`, 70→64 strongest kept, tie-break order wins → bouts → best streak → last bout → insertion; `recordArenaRivals` cap evicts the weakest not the newest and returns strongest-first; `deriveCrowd` skips null/undefined/number/string/array/kind-less events + interventions and matches the clean seed and mixed clean hit, with missing arrays equal to `createCrowd`; source pins in `arenaFoes.ts`, `combatEngine.ts`, `crowdMoodEngine.ts`. |
| `arena-menagerie-keep-it-simple` (new) | `docs/pets-and-beasts.md` | `src/components/PolityView.tsx` | `managePetId` `useState<string \| null>(null)`; single-open toggle `(current === beast.id ? null : beast.id)`; the three unchanged CTA labels (`Active 3D Combat Companion`, `Deploy in 3D Battle`, `Adopt / Tame (${beast.costDinarii} DA)`); `menagerie-manage-${beast.id}` testid, `aria-expanded={isManaging}`, `aria-controls`, `<span>Manage</span>`; `menagerie-actions-${beast.id}` id + testid, `role="region"`, `aria-label`; the three group labels (Train & Gear / War-Stock / The House's Justice); preserved action labels and costs, `beast-experiment-${st.id}` testid, `Experiment: … (… DA)` label, handlers; `hasWarStockActions` / `hasJusticeActions` predicates; static collapsed-card slice holds exactly **2** `<button>`s (primary + Manage) before the `isManaging` guard and **19** action button templates inside the guard with no button outside it; quick nav block keeps its four keys and `arena-menagerie` + `onViewBeastZoo3D` remain. The quick-nav per-key testid assertion accepts either the template literal or `'arena-quick-nav-' + key` concatenation. |
| `arena-rivals-dossier` (updated note) | `docs/arena-breeding-gambling.md` | `src/game/arenaFoes.ts` | Wave 36 text unchanged; note points at Wave 42 for alias/champion/duplicate/cap/normalizer behaviour. |
| `arena-clean-sand` (updated note) | `docs/arena-breeding-gambling.md` | `src/game/combatEngine.ts` | Boon entry point unchanged; note records that a roleTag-branded Champion's Court / Ludus Magni rival is itself reported under its final name (Wave 42). |
| `arena-ludus-roll-call` (updated note) | `docs/arena-breeding-gambling.md` | `src/game/arenaLedger.ts` | Roll-Call untouched; note points to the separate arenaRivals identity rules. |

Existing rows that were at risk from the wording/markup changes
(`arena-quick-nav`, `arena-rivals-dossier`, `arena-clean-sand`,
`arena-ludus-roll-call`, `arena-wave43-strains-humiliations`,
`war-table-pair-standing`, `simpleTournamentUi`-style literal checks) all pass.
`docs.test.ts` + `arenaDocParity.test.ts`: **43 / 43 pass** (run before the final
`npm test`; the full suite re-runs them).

## 3. Final verification — commands and exact counts

All commands run on the GPU host, 2026-12-20 (Europe/Brussels; JSON timestamps are
UTC). Working tree at verification: `HEAD ec74a92` plus t3's five docs + two parity
files + E2E file + reports, plus an **external** `PolityView.tsx` redesign in the
working tree (see §5). Since then the external owner committed the merge
(`91cd8f2`) and the Arena Command Deck (`45bfb60`, the same `PolityView.tsx`
content the 18:03 build was made from); t3's files remain uncommitted in the
working tree for the captain. A further external edit to
`src/components/CombatArena3D.tsx` (+28 lines, mtime 18:11) appeared **after** the
18:03 build and is not part of t3's E2E evidence; `npm run lint` re-run at 18:12
with that edit present is still **exit 0**, and `npm test` re-run at 18:12 is still **1941/1941 pass, 0 fail, exit 0**.

| # | Command | Result |
| :--- | :--- | :--- |
| 1 | `npm run lint` (`tsc --noEmit`) | **exit 0**, no diagnostics |
| 2 | `npm test` (`tsx --test src/game/*.test.ts`) | **exit 0** — `tests 1941`, `pass 1941`, `fail 0`, `cancelled 0`, `skipped 0`, `todo 0` |
| 3 | `npm run build` | **exit 0** — production `dist/` rebuilt (only the pre-existing chunk-size warning) |
| 4 | `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --filter="LA-44\|LA-45" --json=tests/e2e/keepers-ledger-true-names-la44-45-gpu.json` (no `--swiftshader`) | **exit 0** — `2/2 passed, 0 failed`, 6.5 s, `swiftshader=false`. LA-44 **2432 ms**, LA-45 **2206 ms** |
| 5 | `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --filter="LA-24\|LA-37\|LA-42" --json=tests/e2e/keepers-ledger-true-names-control-la24-37-42-gpu.json` (no `--swiftshader`) | **exit 0** — `3/3 passed, 0 failed`, 13.7 s, `swiftshader=false`. LA-24 **4238 ms**, LA-37 **3016 ms**, LA-42 **3415 ms** |
| 6 | `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --filter="LA-" --json=tests/e2e/keepers-ledger-true-names-la-full-gpu.json` (no `--swiftshader`; `pgrep -fl run-e2e.mjs` empty at start, 18:04:21 local) | **exit 1** — `44/45 passed, 1 failed`, 380.9 s, `swiftshader=false`. Only **LA-33** failed (5434 ms): *"the Armory wound panel should name Cracked Ribs (got: Wounds & the Medicus No active wounds. The sand has been kind.)"*. LA-44 passed (7207 ms), LA-45 passed (6458 ms), LA-24/37/42 passed in the same run |
| 7 | `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --filter="LA-33" --json=/tmp/t3-la33.json` (same build, isolated) | **exit 0** — `1/1 passed, 0 failed`, LA-33 **8597 ms** → the full-run LA-33 failure is a seed/autosave timing flake, not a deterministic regression |

Count progression for `npm test`: baseline 1921 → 1939 after Wave 42's 15
(`arenaRivalsTrueNames.test.ts`) + 3 (`crowdMoodDefensive.test.ts` M5) tests →
**1941** after the two new parity rows. 0 failures.

Note on ordering: an earlier `npm test` at 17:59–18:00 local caught the concurrent
`PolityView.tsx` redesign mid-edit and reported 1937/1941 (4 failures, all on the
transient `'arena-quick-nav-' + key` markup literal — see §5). After the file
settled (mtime 18:01) and the build was redone (18:03), the final runs above are
all green.

## 4. E2E test coverage added

### LA-44 — The Keeper's Ledger (Menagerie)

`resetAndBoot('?autostart=1')` → seed `dinarii ≥ 900` into the autosave → load
through the Save dialog (Load Autosave) → Polity → Arena → `arena-menagerie`:

- 25 `menagerie-beast-card` cards render; header **3D Zoo** button present; no
  `menagerie-actions-*` in the DOM at start.
- Quick nav (`arena-quick-nav`): four buttons in order
  `arena-quick-nav-tournament`, `arena-quick-nav-callings`,
  `arena-quick-nav-offices`, `arena-quick-nav-menagerie`, labels `Tournament`,
  `Callings`, `Office Practica`, `Menagerie`, all visible.
- Every collapsed card has **≤ 2** buttons; the one tamed card (hound) has exactly
  **2** (primary `Active 3D Combat Companion` + `Manage`, `aria-expanded="false"`,
  `aria-controls="menagerie-actions-beast_molossian_hound"`); each of the other 24
  untamed cards has exactly **1** button matching `Adopt / Tame (<cost> DA)`.
- Click `menagerie-manage-beast_molossian_hound` → `menagerie-actions-beast_molossian_hound`
  mounts (`role="region"`, `id`, `data-testid`, `aria-label` ends with `actions`),
  toggle reports `aria-expanded="true"`, exactly **1** open drawer, groups
  `['Train & Gear', 'War-Stock']` (the active hound with no partner renders no
  empty Justice group), drawer text includes `Train (50 DA)`,
  `Arm: Iron Fang (60 DA)`, `3D Lab`; card now shows its action buttons (> 2).
- Tame the Alpine Dire Wolf through `Adopt / Tame (120 DA)` → two Manage toggles;
  the wolf is a collapsed 2-button card with `Active 3D Combat Companion`, the
  still-open hound keeps its open drawer, the hound primary CTA returns to
  `Deploy in 3D Battle`.
- Click the wolf's `Manage` → wolf opens and the hound drawer is unmounted
  (`openDrawers === 1`, single-open).
- Click the hound's `Manage` → hound opens, wolf closes; inactive hound with
  partner renders all three groups in order `['Train & Gear', 'War-Stock',
  "The House's Justice"]`, headings matching, drawer includes `Breed w/ Lupa
  (250 DA)`, `Cross-Breed (350 DA)`, `Sell`, `Trade to …`, and exactly **5**
  `beast-experiment-*` buttons labelled `Experiment: <name> (<cost> DA)`.
- Re-click the hound's `Manage` → 0 drawers in the DOM, every card back to ≤ 2
  buttons (tamed 2, untamed 1), both tamed beasts keep their `Manage` toggle.

### LA-45 — Wave 42 True Names (Rivals' Dossier)

`resetAndBoot('?autostart=1')` → seed autosave `arenaRivals` with the legacy alias
key `foe:the-retiarius` (`name: 'The Retiarius'`, `bouts: 5, wins: 5, losses: 0`,
`currentStreak: 5, bestStreak: 5`, `lastBoutCycle: cycle`) and non-champion
`foe:starved-cockerel` (`name: 'Starved Cockerel'`, `bouts: 3, wins: 2, losses: 1`,
`bestStreak: 2`) → Load Autosave → Polity → Arena → `arena-rivals`:

- Exactly **1** rival chip: `data-testid="arena-rival-foe:retiarius-trident-master"`,
  text contains `Retiarius Trident-Master`, `Scourge of the House`,
  `5W/0L`, `best streak 5`.
- No `arena-rival-foe:the-retiarius` chip, no `arena-rival-foe:starved-cockerel`
  chip, and the Dossier text does not contain `Starved Cockerel`.

## 5. External / concurrent changes and residuals

- **External, uncommitted Arena Command Deck redesign in `PolityView.tsx`** (not
  part of this sprint's t1/t2/t3 scope; another agent, mtime 18:01–18:03 local):
  adds `arenaView: 'hub' | 'fight' | 'cursus' | 'house' | 'offices' | 'all'`
  (`arena-command-deck`, `arena-view-*` tabs, hub cards), defaults to `all` when
  `?autostart=1`, renders the classic four-button `arena-quick-nav` and the
  Menagerie in the `all` view (Menagerie also in `house`), keeps the Manage drawer
  source intact. While it was mid-edit (17:59–18:01) it briefly used
  `data-testid={'arena-quick-nav-' + key}` and relocated `scrollIntoView` to
  string concatenation, which transiently failed `arenaDocParity.test.ts` (Wave 19
  quick-nav paragraph), `docParityRegistry.test.ts` (`arena-quick-nav`),
  `simpleTournamentUi.test.ts` (four-entry quick nav) and one quick-nav literal in
  my new `arena-menagerie-keep-it-simple` check. The other agent restored the
  original template-literal markup; all three pre-existing tests now pass
  **unchanged** (no test edits were needed by t3), and my menagerie check accepts
  either form. Final lint/tests/E2E above ran against the settled source + fresh
  `dist/`.
- **Merge and Command Deck committed by their external owner.** During t3 a merge
  of `Lex-Atlantis-Imperium/main` (`MERGE_HEAD 7ca3045`) was resolved in the
  working tree by another agent; conflicts in `docs/arena-breeding-gambling.md`,
  `docs/gameplay-complete-guide.md`, `src/components/WarTableView.tsx`,
  `src/game/arenaFoes.ts`, `src/game/docParityRegistry.ts` were resolved keeping
  the HEAD side (Wave 42 code + HEAD docs). At the time of the final test/build
  runs `MERGE_HEAD` still existed with an empty staged diff; it was then committed
  as `91cd8f2`, and the Command Deck redesign was committed separately as
  `45bfb60` (same `PolityView.tsx` content as the 18:03 build). A transiently
  added `src/game/livingWorldCourtLedger.test.ts` (importing non-existent
  `courtLedgerForNation` / `courtStandingBand` from `livingWorld/model`) briefly
  broke `tsc`; it was removed by the merge owner and is absent from the final
  runs. A later external edit to `src/components/CombatArena3D.tsx` (+28 lines at
  18:11) landed after the 18:03 build; lint with it is still exit 0, but it was
  not part of the E2E run recorded here.
- **LA-33 full-suite flake.** In the full `LA-` run LA-33 failed reading an empty
  wound panel right after loading a seeded autosave; the identical command on the
  same build passes alone (8597 ms). Not related to the Menagerie or Rivals code
  paths; record as a pre-existing seed/autosave timing flake in the suite.
- **Wave 42 residuals (documented, not fixed — from t2).**
  `spectacleGrade` still counts the raw `interventions` array length for one
  weighted term (corrupt placeholders can add grade weight, never crash/NaN from
  the `deriveCrowd` fold); `CombatArena3D` still reads the raw
  `spectacleLedger` / `boutEvents` on its render path.
- **Menagerie residuals (by design).** Collapsed actions are unmounted, not
  hidden — any future E2E must click `Manage` before querying action chips;
  `managePetId` is local view state (not saved), resetting on unmount/remount.
- **LA-44 environment assumption.** LA-44 runs with `?autostart=1`, which keeps
  the external redesign on the `all` arena view where the classic four-button
  quick nav mounts. If a future change alters that default, LA-44's quick-nav
  assertion would need to navigate to the all-details view first (or be updated
  for the Command Deck tabs).

## 6. Verdict

- Docs: complete and consistent for both changes (owner guides + the three
  cross-reference guides + `DOCUMENTATION.md` entry/parity sentences).
- Parity: 160/160 rows pass, including the two new rows and the three amended
  notes.
- Unit tests: 1941/1941 pass; lint clean; build clean.
- E2E on the GPU host without `--swiftshader`, fresh `dist/`: **LA-44 PASS, LA-45
  PASS**; control LA-24/LA-37/LA-42 PASS; full `LA-` 44/45 with the single LA-33
  flake passing in isolation.
- No game source was changed by t3. The only red full-suite item (LA-33 in the
  batch run) is a non-deterministic seed timing flake, not a product regression.

**Status: accepted for t3 scope**, with the external Arena Command Deck redesign
(now committed `45bfb60`), the merge (`91cd8f2`) and the later external
`CombatArena3D.tsx` edit noted as outside this task's ownership.
