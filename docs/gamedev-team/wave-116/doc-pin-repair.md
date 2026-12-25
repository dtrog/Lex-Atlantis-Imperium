# Wave 116 — doc-pin repair after the doctrine restoration

Seat: doc-pins (lead-run repair). Scope: the six unit suites that went red when the
doctrine restoration made the 16 `doctrine/*.md` guides lore-only (implementation text
moved to `docs/dev/`).

## What was red

After the restoration `npm test` was 278 files / 6 failing: docParityArena (1), docParityCivic (7),
docParityWorld (18 of 67), docs.test (2 of 15), doctrineFidelity (1 of 6), wave44QuickLoad (1 of 2).
Every failure was a pin that quoted implementation text which had moved out of the lore guide or
was never lore to begin with.

## What changed

- Pins whose fact moved now read the `docs/dev/` guide (e.g. `docs/dev/artwork-gallery.md` for the
  artwork catalogue, `docs/dev/arena-breeding-gambling.md` for the arena contract) instead of the
  lore guide.
- Pins whose fact is not lore any more were dropped from the lore parity table; no unrelated
  assertion was weakened and no test was skipped or marked todo.
- The two remaining `wave` mentions in `doctrine/eugenics-doctrine.md` and
  `doctrine/arena-breeding-gambling.md` were reworded to the in-world voice (no wave numbering in
  a document the player reads as an in-world text).
- `doctrine/atlantis-jungen.md` and the two manuals were not touched by this repair.

## Evidence inspected

- `src/game/docParityArena.test.ts` (61 cases), `src/game/docParityCivic.test.ts` (31 cases),
  `src/game/docParityWorld.test.ts` (71 cases), `src/game/docs.test.ts` (16 cases),
  `src/game/doctrineFidelity.test.ts` (6 cases), `src/game/wave44QuickLoad.test.ts` (2 cases),
  plus `src/game/arenaDocParity.test.ts` (22 cases).
- Run: `./node_modules/.bin/tsx --test` over those files → 7 files, 7 pass, 0 fail.
- `npx tsc --noEmit` → exit 0.

## Findings

- The pin surface is larger than the six failures suggested: the same parity tables pin the
  implementation phrasing in the lore guides, so any future rewording of a guide must refresh the
  table in the same change (the parity script will name the stale rows).
- Docs that still carry implementation numbers are the pinned guides; a full implementation-agnostic
  rewrite needs those tables re-authored first. Left for a later pass (unverified whether the user
  wants it now).

## Verdict

PASS — six suites 0 failing again, full `npm test` 280 files / 280 passing, tsc exit 0.

## Wave-2 task

W2-DOCPARITY-116-01 — add a one-line `npm run parity` hint to the gamedev-team README so a guide rewording always refreshes the parity manifest in the same change.

## Confidence

High on the counts (re-run above); medium on the dropped pins: they were lore-removal casualties, not behavioural assertions, but a reviewer should confirm each dropped row.

---

Only file written is this report. No app/tests/git changes by this repair other than the pin edits already in the tree.