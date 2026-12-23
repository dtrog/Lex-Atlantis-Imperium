# The Ledger Announces Each Deed Once

The Censor’s Ledger used to replay already-known deeds whenever the campaign state refreshed. A deed now awards its 3D announcement only the first time it enters the ledger; cached, reopened and reloaded ledgers stay quiet. New deeds that arrive while another heavy overlay owns the screen remain queued and are announced in their original order.

## Fresh-entry filter

- `src/game/deedCinematic.ts` exports `takeFreshDeeds(deeds, seen)`. It returns only IDs not already in the supplied Set, then adds them. It is a plain array filter, so reordering or duplicating a known deed does not revive it.
- `src/App.tsx` holds `seenDeedIdsRef: Set<string> | null`. On the first run it baselines all IDs in the existing ledger; subsequent runs call `takeFreshDeeds(deeds, seenDeedIdsRef.current)` and announce only the returned entries. `deedCinematicOpenRef` and `deedQueueRef` serialize several new deeds so one is not lost while a previous announcement is on screen.
- Loading a save sets the baseline from that campaign’s `deeds`, clears the queue and closes the current announcement. Starting a new campaign resets the baseline to `null`. This means the return after a reload does not replay the ledger history.

## Checks

- `src/game/deedCinematic.test.ts` includes “takeFreshDeeds announces each ledger id once and survives reorder, duplicates and reloads”, covering new, already-seen, reordered and baseline sets. The initial run used 10 targeted tests; the complete suite has since grown to 2,323 passing tests.
- `src/game/deedCinematicWiring.test.ts` asserts the App wiring lines for `takeFreshDeeds`, the queue guard and the loaded/new campaign resets.
- The existing `node tests/e2e/deed-cinematic.mjs` browser flow still passes on the final build: the seeded adultery event reaches the Censor’s Ledger cinema and reports the **Adulterer** brand, notoriety 6. That E2E covers the original first-announcement trigger; dedupe and reload baselining are covered by the pure tests and source-contract tests rather than a second browser capture.

![The Censor’s Ledger cinematic still opens for the first newly recorded deed](/Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/screenshots/deed-cinematic-live.png)

Evidence hashes are listed in [arena-return-humiliation-ledger-proof.json](art/arena-return-humiliation-ledger-proof.json). This change only gates the existing announcement; neither the ledger’s rules nor its visual design changed.

## Limits

- The browser proof verifies the first-announcement path; repeated-render and reload suppression rely on the unit/source contracts. The filter is in-memory for the current session and is rebuilt from the loaded campaign on reload.
- A deed is identified by `deed.id`; two visually identical deeds with distinct IDs are intentionally two announcements.