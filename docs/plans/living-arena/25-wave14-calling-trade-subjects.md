# 25 · Wave 14 — Calling Trades: Choose the Subject

> Calling trades currently auto-pick one subject (lowest-value slave/beast,
> first prisoner/remains, lowest-psyche patient, best bred beast, highest-tier
> slave). Let the player choose among all eligible subjects for the trade, with
> the current automatic pick as the default. Spectacles keep their existing
> asset selection in this pass.

## 1. Engine (`src/game/arenaCallings.ts`)

- Add optional trailing preferred-subject id to:
  - `arenaCallingOffer(campaign, id, preferredTradeAssetId?: string)`
  - `performArenaCallingTrade(campaign, id, preferredTradeAssetId?: string)`
- Add `ArenaCallingSubjectOption { id: string; name: string; detail: string }` and:
  ```ts
  export function arenaCallingTradeSubjects(
    campaign: CampaignState,
    id: ArenaCallingId
  ): ArenaCallingSubjectOption[];
  ```
- Eligible lists and default order exactly mirror today's default trade picks:
  - breeder: tamed generation >= 1 beasts, highest `beastPower` first
    (`detail: 'generation N · power P'`); Chemist returns `[]`.
  - slaver: healthy non-active slaves, lowest `slaveValue` first
    (`detail: 'appraisal N DA'`).
  - beastmaster: non-active tamed beasts, lowest `beastSalePrice` first
    (`detail: 'N DA'`).
  - psychiatrist: non-enslaved inmates, lowest `psyche` first
    (`detail: 'psyche N'`).
  - executioner: all prisoners in roster order (`detail: 'war captive'`);
    payout is based on total prisoner count, not the chosen one.
  - eugenicist: living slaves, highest `geneticTier`, then highest `workRate`,
    then id (`detail: 'genetic tier N · workRate W'`).
  - libitinarius: all remains in roster order (`detail: 'awaiting the rites'`);
    payout based on total remains count.
- In `arenaCallingOffer`, each trade branch uses the preferred subject when
  its id is in that calling's eligible list; otherwise it falls back to the
  first/default subject. The rest of the offer (payout, detail) reflects the
  chosen subject. Spectacle offers are unchanged. Preferred ids from a
  different calling/asset category never affect the offer.
- `performArenaCallingTrade` forwards the preferred id to `arenaCallingOffer`
  so the exact previewed subject is used (and a stale/consumed id falls back
  to the default). All eligibility, per-cycle locks, payouts, boons and save
  normalization remain as before.
- Tests: default selection identical to existing tests; each calling returns
  the expected option list/order/detail; choosing a non-default option changes
  sell/treat/assay choice (e.g. second-cheapest slave sold, specific patient
  healed, specific prisoner counted, specific remain named), consumes only
  that asset, and leaves the default untouched when no preference is given;
  invalid/foreign/stale preferred id falls back to default; Chemist list is
  empty and unaffected; offer.detail/payout follow chosen subject.

## 2. App / UI

- App `tradeArenaCalling(id: ArenaCallingId, preferredTradeAssetId?: string)`
  passes the preference to `performArenaCallingTrade(campaign, id, preferred)`.
- `PolityView` prop `onTradeArenaCalling` becomes
  `(id: ArenaCallingId, preferredTradeAssetId?: string) => void`; App and
  PolityView pass it through unchanged otherwise.
- `ArenaCallingsPanel`:
  - per-card local choice map `Record<ArenaCallingId, string | undefined>`
    (or equivalent) in component state;
  - compute `subjects = arenaCallingTradeSubjects(campaign, offer.id)`;
    a preferred id is used only if present in `subjects`, else the first
    option is the effective default. Offer is computed with the effective id;
  - when `subjects.length > 1`, render a compact `<select>` above the trade
    button: `data-testid={`arena-calling-trade-subject-${offer.id}`}`,
    `aria-label={`${definition.name} trade subject`}`, value = effective id,
    options show `{name} — {detail}`. On change set the card's preferred id.
    When 0/1 options, render no select (current compact layout preserved).
  - the trade button calls `onTradeArenaCalling(offer.id, effectiveId)` when
    an id exists (Chemist passes `undefined`). The button, payout and detail
    continue to reflect the chosen subject. Disabled reasons/locks stay.
  - after a trade consumes the selected asset the offer recalculates; a stale
    choice falls back to the next default; the choice map may remain.
- Source tests: selector testid/aria/conditional rendering, effective-choice
  logic, callback passes selected id (and undefined for Chemist), App handler
  forwards preference to `performArenaCallingTrade`, prop type updated.
- Existing E2E tests should still pass because defaults are unchanged; add a
  short browser check choosing a different eligible subject and verifying the
  chosen one is the one consumed/treated.

## 3. Docs & verification

- Update `docs/arena-callings.md` trade sections/UI with the selector,
  option ordering/details and fallback rules; update arena/gameplay/DOCUMENTATION
  summaries and parity rows/checks (helper list order, preferred selection,
  selector testid/callback, defaults unchanged).
- `npm run lint`, full `npm test`, `npm run build`; browser proof on final
  bundle; independent read-only review.
