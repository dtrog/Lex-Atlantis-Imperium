# 47 · The Keeper's Ledger — the Menagerie simplified

> Internal working name: *Wave 43 — The Keeper's Ledger*. In the player-facing docs
> this ships as the named feature **The Keeper's Ledger — the Menagerie simplified**
> (no wave number), because the arena guides already use *Wave 43 — Experimental
> Strains, Humiliations that Please & Richer Births* for the earlier beast-lab wave.

Fewer buttons, fewer panels: the Imperial Menagerie no longer shows a flat row of
up to 24 action chips under every tamed beast. Each of the 25 beast cards keeps its
2D portrait, live `CharacterStage3D` rig, stats and strain badge, shows **one
primary action**, and — once the beast is tamed — **one `Manage` disclosure** that
opens a single drawer with the same actions grouped under three headings.

Owner guide: [`docs/pets-and-beasts.md`](../../pets-and-beasts.md) §I (*The Keeper's
Ledger — the Menagerie simplified*) and §IV.3b (Experimental Strains now live inside
`Manage` → **War-Stock**). Source owner: `src/components/PolityView.tsx` only.

## 1. What changed (`src/components/PolityView.tsx` only)

- **State.** `const [managePetId, setManagePetId] = useState<string | null>(null)`
  (local UI state, no save field) holds the single beast whose drawer is open;
  `null` = all collapsed, which is the default on every boot and every Arena visit.
- **Primary CTA untouched.** `Adopt / Tame (<cost> DA)` for untamed stock,
  `Deploy in 3D Battle` for an inactive tamed beast, `Active 3D Combat Companion`
  for the active beast; the same `disabled` rules (`isActive` or purse short on
  untamed) and `onAdoptOrTameBeast` handler are kept.
- **One `Manage` toggle per tamed beast.**
  `data-testid="menagerie-manage-<id>"`, label **Manage**, `aria-expanded={isManaging}`,
  `aria-controls="menagerie-actions-<id>"`, a rotating chevron (`aria-hidden`).
  Clicking toggles `setManagePetId(current => current === beast.id ? null : beast.id)`
  — **single-open**: opening another beast closes the previous one; re-clicking the
  open toggle closes every drawer.
- **One drawer per open beast.** `<div id="menagerie-actions-<id>"
  data-testid="menagerie-actions-<id>" role="region"
  aria-label="<beast name> actions">` — a single bordered region containing the
  grouped action sets. It is mounted only while `isManaging`; collapsed actions are
  **unmounted**, not hidden.
- **Three grouped action sets** (`role="group"` with `aria-label` and a heading;
  each group renders only when it has at least one action):

  | Group | Actions (original labels, costs, disabled rules, titles, testids and handlers preserved) |
  | :--- | :--- |
  | **Train & Gear** | `Train (50 DA)` → `onTrainBeast`; `Arm: Iron Fang (60 DA)` → `onArmBeast(..., 'iron_fang')`; `3D Lab` → `onViewBeastLab3D` |
  | **War-Stock** | `Breed w/ <partner first name> (250 DA)` + `Cross-Breed (350 DA)` when another tamed beast exists (`hasPartner`); `Splice Genetics (180 DA)` (`hasSplicing`); `Clone (200 DA + 60 E)` at `hegemon` with the `isLegionReady` disabled rule + reason title; the five `Experiment: <name> (<cost> DA)` buttons (`data-testid="beast-experiment-<id>"`, `✓` once borne, disabled when borne or short purse); `Chemical Bath (70 DA)`, `Gene-Mod (130 DA)`, `Radiation (110 DA)` at `hegemon`; `Hybrid w/ Slave\|Heir\|Spouse: <name> (300 DA)` when `hasSplicing` and the subject exists |
  | **The House's Justice** | `Sell` (inactive only); `Exile`, `Arena`, `Terminate Before Family` (with a spouse, through `setInteractionNotice`); `Trade to <nation first name>` (inactive, with a non-subjugated nation) |

  Group predicates: `hasWarStockActions = hasPartner || hasSplicing || stage ===
  'hegemon' || EXPERIMENTAL_STRAINS.length > 0`; `hasJusticeActions = !isActive ||
  Boolean(campaign.dynasty.spouseName) || (hasTradeNation && !isActive)`.
  Train & Gear always has actions for a tamed beast, so it always renders.
- **Untouched.** Panel header + subtitle, the **3D Zoo** header button, the 25
  cards' 2D portrait `<img>` and live `CharacterStage3D` canvas, stats line, strain
  badge, all `on*` handlers in `App.tsx`, and every engine/cost/save rule. Only
  chip padding/font size were compacted.
- **Tradeoff.** Because collapsed actions are unmounted, any test or script that
  queries an action chip (e.g. `beast-experiment-*`) must first click `Manage` on
  that beast. No existing E2E referenced the Menagerie action chips; the
  Adopt/Tame path still works from the primary CTA.

## 2. Button counts (from the menagerie-ui report, headless AppDriver runtime)

Fresh hegemon roster + one tamed wild beast; total `<button>` inside the
`arena-menagerie` panel (header + all 25 cards):

| State | Before | After |
| :--- | ---: | ---: |
| Fresh boot, all collapsed | 38 | 27 (the 27th is the header 3D Zoo button; 26 on cards) |
| Fresh boot, hound drawer open | — | 39 |
| After taming a second beast, all collapsed | 56 | 28 |
| After taming, hound drawer open | — | 44 |
| After taming, panther drawer open | — | 42 |

Per card:

| Card state | Before | After collapsed | After expanded |
| :--- | ---: | ---: | ---: |
| Untamed | 1 | 1 | — |
| Fresh active hound | 13 | 2 | 14 |
| Inactive hound after taming a second beast | 17 | 2 | 18 |
| Active tamed panther | 15 | 2 | 16 |
| Theoretical maximum action set | 24 | 2 | 25 |

The runtime check also confirmed portrait `<img>` + `CharacterStage3D` canvas in
all 25 cards and the quick nav's four buttons/labels intact.

## 3. Documentation, parity and E2E (t3 — integrator)

- `docs/pets-and-beasts.md`: §I gains *The Keeper's Ledger — the Menagerie
  simplified* (primary CTA, `Manage` toggle/testids and ARIA, single-open, the
  drawer, the three-group table, unmounted actions, presentation-only);
  §IV.3b points the strain buttons at `Manage` → **War-Stock**.
- `docs/gameplay-complete-guide.md`, `docs/feature-overview-good-and-evil.md`
  (Arena table + §9 Menagerie row), `DOCUMENTATION.md` (entry bullet + parity
  sentence): the Menagerie simplification is documented.
- `src/game/docParityRegistry.ts`: new row `arena-menagerie-keep-it-simple`
  (doc `docs/pets-and-beasts.md`, owner `src/components/PolityView.tsx`).
- `src/game/docParityRegistry.test.ts`: `ENGINE_CHECKS['arena-menagerie-keep-it-simple']`
  pins the `managePetId` state and single-open toggle, the three CTA labels, the
  `Manage` testids/ARIA, the drawer region/heading strings, the preserved action
  labels/costs and `beast-experiment-*` testid, the group predicates, and the
  collapsed-card button count (static card slice: exactly 2 buttons before the
  `isManaging` guard — primary + Manage; 19 action button templates inside the
  guard, all unmounted while collapsed).
- `tests/e2e/living-arena.e2e.mjs`: **LA-44** — Polity → Arena, `arena-menagerie`,
  all 25 cards collapsed with ≤2 buttons (exactly 2 for the tamed hound = primary +
  Manage, exactly 1 `Adopt / Tame (<cost> DA)` for each untamed card), no drawer in
  the DOM, quick nav still 4 buttons/labels; clicking
  `menagerie-manage-beast_molossian_hound` opens
  `menagerie-actions-beast_molossian_hound` (`role=region`, `aria-expanded=true`,
  groups `Train & Gear` + `War-Stock`, `Train (50 DA)`, `Arm: Iron Fang (60 DA)`,
  `3D Lab`); taming the Alpine Dire Wolf through `Adopt / Tame (120 DA)` yields a
  second two-button card with the active CTA; opening the wolf closes the hound
  (single-open); opening the inactive hound shows all three groups in order
  (`Train & Gear`, `War-Stock`, `The House's Justice`) with `Breed w/ Lupa (250 DA)`,
  `Cross-Breed (350 DA)`, `Sell`, `Trade to …` and five `Experiment: … (… DA)`
  buttons (`beast-experiment-*`); re-clicking closes every drawer and all cards
  return to ≤2 buttons.

## 4. Residuals

- The collapse is a presentation change only; there is no new keyboard shortcut or
  persisted "last opened" drawer. `managePetId` resets when the Polity view
  unmounts/remounts.
- Collapsed actions are unmounted by design (that is what removes them from tab
  order and the accessibility tree); any future E2E must click `Manage` first.
- The concurrent "Arena Command Deck" redesign in `PolityView.tsx` (not part of this
  wave) moves the Menagerie behind the `house`/`all` arena views; `?autostart=1`
  boots into `all`, which is what LA-44 uses.
