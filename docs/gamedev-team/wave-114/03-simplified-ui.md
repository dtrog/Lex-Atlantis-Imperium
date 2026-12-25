# Wave 114 — 03 · Simplified School UI/UX (Lane C · w114-ui)

## Verdict

**Done.** The long ladder UI is gone: each school now presents one compact visible
surface — the Strike Palette (four methods: assassinate / Zersetzung / torture /
humiliate; one target roster; one dice button per school; one plain result line) —
while the legacy ledgers (Four Bloods, the operations ladder with its per-rung
reasons, the executions block, Jungen shadow work and candidates) live on inside
collapsed `<details>`, unchanged and fully functional.

- `src/components/SchoolStrikePanel.tsx` (new) — the shared compact Strike Palette
  rendered for both schools: target roster (autonomous agents, pets, family, the
  consort, the psychiatrist — anyone is fair game), the four method buttons
  (Elite-gated per school), one in-world result line. It resolves the engine
  exports `madchenStrike` / `jungeStrike` / `rollJungeDarkness` and the rosters
  `madchenTargetList` / `jungeTargetList` through a typed bridge, and — while
  Lanes A and B are still landing those exports — builds the same roster client-side
  from `campaign.autonomousAgents`, `campaign.pets`, the dynasty, the consort and
  the hired family psychiatrist. The four exports are not yet on disk anywhere in
  `src/game/*`; the bridge assumes they will land in `src/game/madchenOperations.ts`
  (madchen) and `src/game/jungenEngine.ts` (jungen), matching the brief's function
  names. If Lane A lands them under another import site, only the bridge in
  `SchoolStrikePanel.tsx` needs re-pointing.
- `src/components/MadchenOperationsPanel.tsx` — reworked: compact per-girl card
  (bloodlust value + die, kept visible — the E2E fleet rolls it), one result line,
  then three collapsed details: Four Bloods rites, the operations ladder (reasons,
  sealed rungs, hunger box, ops log all intact), and the executions block.
- `src/components/JungenOperationsPanel.tsx` — reworked to the same silhouette:
  the jungen Strike Palette + darkness die up top, `jungen-panel-notice` result
  line, then collapsed shadow-work and candidate ledgers (candidates auto-open when
  no son is enrolled yet).
- `src/components/PolityView.tsx` / `src/App.tsx` — new optional props
  `onMadchenStrike`, `onRollJungeDarkness`, `onJungeStrike` wired exactly like the
  existing bloodlust/execution pattern. While the engine exports are absent, the
  handlers answer with an in-world refusal toast ("The Strike Palette is still
  being drawn in the engine — the Atlantis Mädchen cannot strike yet."), so the UI
  is never silently dead; once the exports land, the same handlers drive
  `setCampaign(res.state)` + seal-stamp audio.
- **Gate:** `npm run lint` exit 0 (tsc --noEmit). `src/game/progressionGuide.test.ts`
  (the parity lock on the Mädchen panel and PolityView wiring) passes 9/9.
- **E2E fleet:** the testids the fleet depends on are preserved —
  `madchen-bloodlust-roll-<heirId>`, `madchen-bloodlust-value-<heirId>` (visible),
  `madchen-op-reason-*`, `madchen-executions-*`, the blood-rite ledger, and the ops
  ladder — all reachable inside their collapsed ledgers. Three fleet files were
  updated in the same commit to open the ledgers before clicking (below);
  `tests/e2e/madchen-strike-cinematic.mjs` needed no edit — it already sets
  `details.open = true` on the executions ledger itself.

Naming rule honoured throughout: **Atlantis Mädchen** (umlaut ä) and **Atlantis
Jungen**, never translated, in every UI string, testid, handler and this report.

## Wave-2 task

W2-SCHOOL-UI-114-01 — Wave 2: once Lanes A and B land `jungeStrike` /
`rollJungeDarkness` / `jungeTargetList` (jungenEngine) and `madchenStrike` /
`madchenTargetList` (madchenOperations), re-point the bridge in
`src/components/SchoolStrikePanel.tsx` to the real exports (delete the client-side
roster fallback), gate each method on the engine's own per-target eligibility, and
rewrite `tests/e2e/madchen-arena-gameplay.mjs` against the strike era — its
"Feed the ledger" flow references a `madchen-op-feed-ledger-*` button that no
longer exists in src and was already red before this wave.

## Confidence

High. The compact silhouettes render from pure `CampaignState` with no new engine
assumptions; every parity-locked unit assertion (panel markup, PolityView JSX,
reason count) still passes; the lint gate is green; and the E2E edits are minimal
open-a-details steps that mirror what the strike-cinematic test already did.

## Changed files

### Source (write scope)

- `src/components/SchoolStrikePanel.tsx` — new: shared Strike Palette + engine bridge + roster fallback.
- `src/components/MadchenOperationsPanel.tsx` — compact card up top; rites / ladder / executions moved into collapsed details (content verbatim).
- `src/components/JungenOperationsPanel.tsx` — jungen palette + darkness die up top; shadow work / candidates collapsed.
- `src/components/PolityView.tsx` — three new optional props, destructured and passed; Mädchen palette rendered via a separate `SchoolStrikePanel` block (the parity-locked `<MadchenOperationsPanel … />` JSX is untouched).
- `src/App.tsx` — handlers `onMadchenStrike` / `onJungeStrike` / `onRollJungeDarkness` wired through the bridge with in-world refusal fallbacks.

### E2E edits (explicit, same commit)

- `tests/e2e/madchen-blood-rites.mjs` — `ensureRites` opens the `madchen-blood-rites` details before its width wait; roll/step flow untouched.
- `tests/e2e/verb-smoke-manifest.mjs` — new shared `openMadchenLedger(driver, ledgerTestId)` helper; verb 1 prepare opens the rites ledger, verbs 3 and 4 prepares open the ops ladder before the CTA waits.
- `tests/e2e/madchen-arena-gameplay.mjs` — opens the ops ladder after landing on the lineage tab (and again after the fresh-browser handoff) so refusal geometry and the sabotage CTA stay measurable. Its `madchen-op-feed-ledger-*` flow was already out of sync with src before this wave and is handed to Wave 2 above.

### Not touched (as instructed)

- `src/game/*` — zero engine edits.
- `scripts/test-parity-manifest.json` — untouched.
