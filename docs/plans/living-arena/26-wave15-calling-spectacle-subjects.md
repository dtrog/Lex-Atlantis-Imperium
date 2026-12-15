# 26 · Wave 15 — Calling Spectacles: Choose the Fighter

> Wave 14 let players choose trade subjects. This pass completes the pair:
> every calling spectacle with multiple eligible fighters exposes a subject
> selector, sends exactly the chosen fighter through the existing arena launch,
> and keeps the old automatic pick as the default. No new arena category, no
> save field, no changed purses or boons.

## 1. Engine (`arenaCallings.ts`)

- Add `arenaCallingSpectacleSubjects(campaign, id): ArenaCallingSubjectOption[]`
  (reuse the existing `{ id, name, detail }` option shape) with eligible
  spectacle subjects in the current default order:
  - **breeder** and **eugenicist**: living slaves with `geneticTier >= 2` in
    roster order; detail `genetic tier N · health H`.
  - **slaver**: living slaves, sorted by `combatLevel` desc, then `health`
    desc, then id asc (the current default pick); detail
    `combat level N · health H`.
  - **psychiatrist** and **libitinarius**: all asylum inmates in roster order;
    detail `psyche P`.
  - **executioner**: condemned in the launcher's precedence order —
    asylum inmates (detail `asylum inmate`), then prisoners (`war captive`),
    then Unterkind (`Unterkind`). Selecting any of them must make the
    launcher use that exact subject (not the first in another category).
  - **chemist**: all prisoners in roster order; detail `war captive`.
  - **beastmaster**: the active tamed beast only (0 or 1 option; detail
    `active beast`). No selector will show for 0/1.
- Add optional trailing fourth parameter `preferredSpectacleAssetId?: string`
  to `arenaCallingOffer(campaign, id, preferredTradeAssetId?, preferredSpectacleAssetId?)`.
  Each spectacle branch calls the relevant subject picker with the preference
  (valid eligible id wins, else existing default). Spectacle availability,
  payout/purse, boon, detail and `assetId` reflect the selected fighter.
  Trade selection is independent; an id from the other side is ignored.
- The spectator categories keep their existing launch mapping:
  breeder/eugenicist → `monstrum_match`; slaver → `slave_ludus`;
  beastmaster → `beast_venatio`; psychiatrist/libitinarius → `ludi_asyli`;
  executioner → `poultry_spectacle`; chemist → `captivi_arena`.
- `recordArenaCallingSpectacle(campaign, id)` is unchanged; it still records
  only after the launch succeeds and does not need the chosen subject id.
- Tests: option lists/orders/details for all eight callings; default offer
  unchanged; each preference changes `offer.spectacle.assetId`/detail (trade
  side unaffected); invalid/foreign/stale ids fall back to default; spectacle
  availability forced through eligibility lists; boons unaffected by subject.

## 2. Launchers (`App.tsx`)

- Extend `launchSpectatorBout(category, calling?, subjectId?)` with a third
  optional `subjectId`. When provided it must be used **strictly** for the
  applicable categories, with no silent fallback to another fighter:
  - `poultry_spectacle`: find the selected id among asylum inmates, then
    prisoners, then Unterkind, building the matching `fighter.kind`.
  - `captivi_arena`: the selected prisoner.
  - `monstrum_match`: the selected living tier-2+ spliced slave.
  - `ludi_asyli`: the selected asylum inmate.
  - Other categories (madchen/unterkind/poultry helper unaffected) ignore the
    optional subject (non-calling callers pass none).
  - If `subjectId` is given but not eligible for that category, treat as no
    fighter (show toast, return false) — never send someone else.
- `launchOwnFighterBout` already takes `fighterId` for `slave_ludus`; slaver
  uses it for the chosen subject. `beast_venatio` has a single active tamed
  beast.
- `stageArenaCalling(id, preferredSpectacleAssetId?)`: compute
  `arenaCallingOffer(campaign, id, undefined, preferredSpectacleAssetId)` and
  pass `offer.spectacle.assetId` into the spectator launch calls as the third
  arg (`monstrum_match`, `ludi_asyli`, `poultry_spectacle`, `captivi_arena`).
  Slaver keeps passing its chosen asset as `fighterId` to
  `launchOwnFighterBout('slave_ludus', offer.spectacle.assetId, id)`;
  beastmaster uses the active beast. Record standing only after launch true.
- App/PolityView prop `onStageArenaCalling` becomes
  `(id: ArenaCallingId, preferredSpectacleAssetId?: string) => void`.

## 3. Panel (`ArenaCallingsPanel.tsx`)

- Keep the Wave 14 trade choice map. Add a parallel local
  `spectacleChoices: Partial<Record<ArenaCallingId, string>>`.
- For each calling compute `tradeSubjects`, `tradeChoice`/effective id,
  `spectacleSubjects = arenaCallingSpectacleSubjects(campaign, id)`,
  effective spectacle id (valid preferred else first), then
  `arenaCallingOffer(campaign, id, effectiveTradeId, effectiveSpectacleId)`.
- In the spectacle box, when `spectacleSubjects.length > 1`, show a compact
  `<select>`:
  - `data-testid={`arena-calling-spectacle-subject-${offer.id}`}`
  - `aria-label={`${definition.name} spectacle subject`}`
  - label text `Choose spectacle subject`
  - options `{name} — {detail}`; value effective spectacle id;
    disabled when `!spectacleAvailable`.
  - 0/1 options render no select (Beastmaster usually none, single prisoners
    etc).
- Spectacle button calls
  `onStageArenaCalling(offer.id, effectiveSpectacleId)`; preview detail,
  purse and boon reflect the selected fighter. Trade button continues to
  pass its chosen trade subject.
- Source tests: new selector testid/aria/conditional; state/effective choice
  and stale fallback; offer gets both preferences; callback passes spectacle
  id; props/App signatures updated; existing trade-selector behavior stays.

## 4. Docs & verification

- Update `docs/arena-callings.md` (all spectacle sections, UI/wiring, option
  table/orders/details, selector testid, strict launch selection, fallback,
  defaults unchanged, no new save field, beastmaster single option).
  Update arena/gameplay/DOCUMENTATION summaries and parity rows/checks for
  the new helper, preference arg, selector and launcher wiring. Existing
  parity pins on `onStageArenaCalling(offer.id)` / launch calls must change.
- `npm run lint`, full `npm test`, `npm run build`.
- E2E: existing LA-01..16 should pass with defaults unchanged; add a focused
  browser check (LA-17) seeding at least two eligible spectacle subjects
  (e.g. two healthy slaves for Slaver, or two asylum inmates for
  Psychiatrist/Libitinarius), choosing the non-default subject, confirming
  the preview/button title updates, launching, and verifying the autosaved
  spectatorBout fighter id/category and auto-saved calling standing. Also
  assert cards with 0/1 eligible spectacle subject show no spectacle
  selector. Rebuild final, run full LA-* and refresh screenshot if useful.
- Independent read-only review of option lists, preference handling, strict
  subjectId in the four spectator launch branches, App/UI callback wiring,
  stale fallback and docs/parity.
